import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { firstValueFrom } from "rxjs";
import { CreateBookDto } from "../books/dto/create-book.dto";

@Injectable()
export class ExternalBooksService {
  private readonly logger = new Logger(ExternalBooksService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService
  ) {}

  async findByIsbn(isbn: string): Promise<CreateBookDto | null> {
    try {
      const google = await this.findWithGoogleBooks(isbn);
      if (google) {
        return google;
      }
    } catch (error) {
      this.logger.warn(
        `Google Books lookup failed for ISBN ${isbn}: ${this.formatError(error)}`
      );
    }

    try {
      return await this.findWithOpenLibrary(isbn);
    } catch (error) {
      this.logger.warn(
        `Open Library lookup failed for ISBN ${isbn}: ${this.formatError(error)}`
      );
      return null;
    }
  }

  async search(query: string): Promise<CreateBookDto[]> {
    const googleBase = this.configService.get<string>(
      "GOOGLE_BOOKS_API_URL",
      "https://www.googleapis.com/books/v1/volumes"
    );
    const response = await firstValueFrom(
      this.httpService.get(googleBase, {
        params: {
          q: query,
          maxResults: 10
        }
      })
    );

    return (response.data.items ?? []).map((item: any) => this.mapGoogleItem(item));
  }

  private async findWithGoogleBooks(isbn: string): Promise<CreateBookDto | null> {
    const googleBase = this.configService.get<string>(
      "GOOGLE_BOOKS_API_URL",
      "https://www.googleapis.com/books/v1/volumes"
    );
    const response = await firstValueFrom(
      this.httpService.get(googleBase, {
        params: { q: `isbn:${isbn}` }
      })
    );

    const item = response.data.items?.[0];
    return item ? this.mapGoogleItem(item) : null;
  }

  private async findWithOpenLibrary(isbn: string): Promise<CreateBookDto | null> {
    const baseUrl = this.configService.get<string>(
      "OPEN_LIBRARY_API_URL",
      "https://openlibrary.org"
    );
    const response = await firstValueFrom(
      this.httpService.get(`${baseUrl}/isbn/${isbn}.json`, {
        validateStatus: () => true
      })
    );

    if (response.status >= 400 || !response.data) {
      return null;
    }

    const data = response.data;
    const authors = await this.resolveOpenLibraryAuthors(data.authors, baseUrl);

    return {
      title: data.title,
      authors,
      isbn13: isbn.length === 13 ? isbn : undefined,
      isbn10: isbn.length === 10 ? isbn : undefined,
      publisher: data.publishers?.[0],
      description:
        typeof data.description === "string"
          ? data.description
          : data.description?.value,
      coverImageUrl: `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`,
      publishedDate: data.publish_date,
      categories: []
    };
  }

  private mapGoogleItem(item: any): CreateBookDto {
    const info = item.volumeInfo ?? {};
    const identifiers = info.industryIdentifiers ?? [];

    return {
      title: info.title,
      authors: info.authors ?? [],
      isbn10: identifiers.find((entry: any) => entry.type === "ISBN_10")?.identifier,
      isbn13: identifiers.find((entry: any) => entry.type === "ISBN_13")?.identifier,
      publisher: info.publisher,
      description: info.description,
      coverImageUrl: info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail,
      publishedDate: info.publishedDate,
      categories: info.categories ?? [],
      pageCount: info.pageCount,
      language: info.language
    };
  }

  private async resolveOpenLibraryAuthors(
    refs: Array<{ key?: string }> | undefined,
    baseUrl: string
  ): Promise<string[]> {
    if (!Array.isArray(refs) || refs.length === 0) {
      return [];
    }

    const names = await Promise.all(
      refs.map(async (ref) => {
        if (!ref?.key) {
          return null;
        }

        try {
          const response = await firstValueFrom(
            this.httpService.get(`${baseUrl}${ref.key}.json`, {
              validateStatus: () => true
            })
          );

          if (response.status >= 400) {
            return null;
          }

          const name = response.data?.name;
          return typeof name === "string" && name.trim() ? name.trim() : null;
        } catch {
          return null;
        }
      })
    );

    return names.filter((name): name is string => Boolean(name));
  }

  private formatError(error: unknown) {
    if (error instanceof Error) {
      return error.message;
    }

    return "Unknown error";
  }
}
