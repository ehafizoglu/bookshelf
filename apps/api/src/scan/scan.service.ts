import { Injectable } from "@nestjs/common";
import { BooksService } from "../books/books.service";
import { ExternalBooksService } from "./external-books.service";

@Injectable()
export class ScanService {
  constructor(
    private readonly booksService: BooksService,
    private readonly externalBooksService: ExternalBooksService
  ) {}

  async scanIsbn(userId: string, isbn: string) {
    const owned = await this.booksService.findByIsbnInCollection(userId, isbn);

    if (owned) {
      return {
        status: "owned",
        userBookId: owned.id,
        book: owned.book,
        location: owned.slot
          ? {
              shelfId: owned.slot.shelfId,
              shelfName: owned.slot.shelf.name,
              row: owned.slot.row,
              column: owned.slot.column
            }
          : null
      };
    }

    const external = await this.externalBooksService.findByIsbn(isbn);
    if (external) {
      return {
        status: "not-owned",
        book: external,
        location: null
      };
    }

    return {
      status: "not-found",
      book: null,
      location: null
    };
  }

  search(query: string) {
    return this.externalBooksService.search(query);
  }
}
