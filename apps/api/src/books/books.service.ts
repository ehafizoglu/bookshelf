import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { CreateBookDto } from "./dto/create-book.dto";
import { SearchBooksDto } from "./dto/search-books.dto";
import { UpdateOwnedBookDto } from "./dto/update-owned-book.dto";

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function serializeList(values?: string[]) {
  return JSON.stringify(values ?? []);
}

function parseList(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapBook<T extends { authorsText: string; categoriesText: string }>(book: T) {
  return {
    ...book,
    authors: parseList(book.authorsText),
    categories: parseList(book.categoriesText)
  };
}

function mapUserBook<
  T extends {
    book: { authorsText: string; categoriesText: string };
    slot?: { shelf?: { name: string } } | null;
  }
>(userBook: T) {
  return {
    ...userBook,
    book: mapBook(userBook.book)
  };
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async removeOwnedBook(userId: string, userBookId: string) {
    const item = await this.prisma.userBook.findUnique({
      where: { id: userBookId },
      select: {
        id: true,
        userId: true,
        status: true
      }
    });

    if (!item || item.status !== "OWNED") {
      throw new BadRequestException("Owned book not found");
    }

    if (item.userId !== userId) {
      throw new ForbiddenException("Book does not belong to current user");
    }

    await this.prisma.userBook.delete({
      where: { id: userBookId }
    });

    return { success: true };
  }

  async updateOwnedBook(userId: string, userBookId: string, dto: UpdateOwnedBookDto) {
    const item = await this.prisma.userBook.findUnique({
      where: { id: userBookId },
      select: {
        id: true,
        userId: true,
        status: true
      }
    });

    if (!item || item.status !== "OWNED") {
      throw new BadRequestException("Owned book not found");
    }

    if (item.userId !== userId) {
      throw new ForbiddenException("Book does not belong to current user");
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const userBook = await tx.userBook.update({
        where: { id: userBookId },
        data: {
          acquiredAt: dto.acquiredAt ? new Date(dto.acquiredAt) : null,
          acquiredPrice: typeof dto.acquiredPrice === "number" ? dto.acquiredPrice : null,
          acquiredFrom: dto.acquiredFrom?.trim() || null,
          notes: dto.notes?.trim() || null
        },
        include: {
          book: true,
          slot: {
            include: {
              shelf: true
            }
          }
        }
      });

      if (typeof dto.pageCount === "number") {
        await tx.book.update({
          where: { id: userBook.bookId },
          data: {
            pageCount: dto.pageCount
          }
        });
        userBook.book.pageCount = dto.pageCount;
      }

      return userBook;
    });

    return mapUserBook(updated);
  }

  async createOwnedBook(userId: string, dto: CreateBookDto) {
    const book = await this.findOrCreateBook(dto);

    const existing = await this.prisma.userBook.findUnique({
      where: {
        userId_bookId_status: {
          userId,
          bookId: book.id,
          status: "OWNED"
        }
      },
      include: {
        slot: {
          include: {
            shelf: true
          }
        }
      }
    });

    if (existing) {
      throw new BadRequestException({
        message: "Book already exists in collection",
        location: existing.slot
          ? {
              shelfId: existing.slot.shelfId,
              shelfName: existing.slot.shelf.name,
              row: existing.slot.row,
              column: existing.slot.column
            }
          : null
      });
    }

    const created = await this.prisma.userBook.create({
      data: {
        userId,
        bookId: book.id,
        status: "OWNED",
        acquiredAt: dto.acquiredAt ? new Date(dto.acquiredAt) : undefined,
        acquiredPrice:
          typeof dto.acquiredPrice === "number" ? dto.acquiredPrice : undefined,
        acquiredFrom: dto.acquiredFrom,
        notes: dto.notes
      },
      include: {
        book: true
      }
    });

    return mapUserBook(created);
  }

  async listUserBooks(userId: string) {
    const items = await this.prisma.userBook.findMany({
      where: { userId, status: "OWNED" },
      include: {
        book: true,
        slot: {
          include: {
            shelf: true
          }
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return items.map(mapUserBook);
  }

  async searchCollection(userId: string, params: SearchBooksDto) {
    const query = params.query?.trim().toLowerCase();
    const title = params.title?.trim().toLowerCase();
    const author = params.author?.trim().toLowerCase();
    const isbn = params.isbn?.trim();

    const bookWhere = {
      ...(isbn
        ? {
            OR: [{ isbn10: isbn }, { isbn13: isbn }]
          }
        : {}),
      ...(title
        ? {
            normalizedTitle: {
              contains: title
            }
          }
        : {}),
      ...(author
        ? {
            normalizedAuthor: {
              contains: author
            }
          }
        : {}),
      ...(query
        ? {
            OR: [
              { normalizedTitle: { contains: query } },
              { normalizedAuthor: { contains: query } },
              { isbn10: query },
              { isbn13: query }
            ]
          }
        : {})
    };

    const items = await this.prisma.userBook.findMany({
      where: {
        userId,
        status: "OWNED",
        book: bookWhere
      },
      include: {
        book: true,
        slot: {
          include: {
            shelf: true
          }
        }
      }
    });

    return items.map(mapUserBook);
  }

  async findByIsbnInCollection(userId: string, isbn: string) {
    const item = await this.prisma.userBook.findFirst({
      where: {
        userId,
        status: "OWNED",
        book: {
          OR: [{ isbn10: isbn }, { isbn13: isbn }]
        }
      },
      include: {
        book: true,
        slot: {
          include: {
            shelf: true
          }
        }
      }
    });

    return item ? mapUserBook(item) : null;
  }

  async findOrCreateBook(dto: CreateBookDto) {
    const identifiers = [
      dto.isbn13 ? { isbn13: dto.isbn13 } : undefined,
      dto.isbn10 ? { isbn10: dto.isbn10 } : undefined
    ].filter(
      (value): value is { isbn13: string } | { isbn10: string } =>
        value !== undefined
    );

    const existing = await this.prisma.book.findFirst({
      where:
        identifiers.length > 0
          ? { OR: identifiers }
          : {
              normalizedTitle: normalize(dto.title),
              normalizedAuthor: normalize(dto.authors.join(" "))
            }
    });

    if (existing) {
      return this.prisma.book.update({
        where: { id: existing.id },
        data: {
          title: dto.title,
          normalizedTitle: normalize(dto.title),
          authorsText: serializeList(dto.authors),
          normalizedAuthor: normalize(dto.authors.join(" ")),
          publisher: dto.publisher,
          description: dto.description,
          coverImageUrl: dto.coverImageUrl,
          categoriesText: serializeList(dto.categories),
          publishedDate: dto.publishedDate,
          pageCount: dto.pageCount,
          language: dto.language,
          isbn10: dto.isbn10,
          isbn13: dto.isbn13
        }
      });
    }

    return this.prisma.book.create({
      data: {
        title: dto.title,
        normalizedTitle: normalize(dto.title),
        authorsText: serializeList(dto.authors),
        normalizedAuthor: normalize(dto.authors.join(" ")),
        isbn10: dto.isbn10,
        isbn13: dto.isbn13,
        publisher: dto.publisher,
        description: dto.description,
        coverImageUrl: dto.coverImageUrl,
        categoriesText: serializeList(dto.categories),
        publishedDate: dto.publishedDate,
        pageCount: dto.pageCount,
        language: dto.language,
        source: "manual"
      }
    });
  }
}
