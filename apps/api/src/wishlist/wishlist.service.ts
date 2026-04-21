import {
  BadRequestException,
  ForbiddenException,
  Injectable
} from "@nestjs/common";
import { BooksService } from "../books/books.service";
import { PrismaService } from "../prisma.service";
import { CreateWishlistItemDto } from "./dto/create-wishlist-item.dto";
import { PurchaseWishlistItemDto } from "./dto/purchase-wishlist-item.dto";
import { UpdateWishlistItemDto } from "./dto/update-wishlist-item.dto";

@Injectable()
export class WishlistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly booksService: BooksService
  ) {}

  list(userId: string) {
    return this.prisma.wishlistItem.findMany({
      where: { userId },
      include: { book: true },
      orderBy: [{ priority: "asc" }, { createdAt: "desc" }]
    });
  }

  async create(userId: string, dto: CreateWishlistItemDto) {
    const owned = dto.isbn13
      ? await this.booksService.findByIsbnInCollection(userId, dto.isbn13)
      : null;

    if (owned) {
      throw new BadRequestException("Book already exists in collection");
    }

    const book = await this.booksService.findOrCreateBook(dto);

    return this.prisma.wishlistItem.upsert({
      where: {
        userId_bookId: {
          userId,
          bookId: book.id
        }
      },
      update: {
        desiredFrom: dto.desiredFrom,
        notes: dto.notes,
        priority: dto.priority ?? 3
      },
      create: {
        userId,
        bookId: book.id,
        desiredFrom: dto.desiredFrom,
        notes: dto.notes,
        priority: dto.priority ?? 3
      },
      include: {
        book: true
      }
    });
  }

  async update(userId: string, wishlistId: string, dto: UpdateWishlistItemDto) {
    const item = await this.prisma.wishlistItem.findUnique({
      where: { id: wishlistId }
    });

    if (!item) {
      throw new BadRequestException("Wishlist item not found");
    }

    if (item.userId !== userId) {
      throw new ForbiddenException("Wishlist item does not belong to current user");
    }

    return this.prisma.wishlistItem.update({
      where: { id: wishlistId },
      data: {
        priority: dto.priority,
        desiredFrom: dto.desiredFrom,
        notes: dto.notes
      },
      include: {
        book: true
      }
    });
  }

  async remove(userId: string, wishlistId: string) {
    const item = await this.prisma.wishlistItem.findUnique({
      where: { id: wishlistId }
    });

    if (!item) {
      throw new BadRequestException("Wishlist item not found");
    }

    if (item.userId !== userId) {
      throw new ForbiddenException("Wishlist item does not belong to current user");
    }

    await this.prisma.wishlistItem.delete({ where: { id: wishlistId } });

    return { success: true };
  }

  async purchase(userId: string, wishlistId: string, dto: PurchaseWishlistItemDto) {
    const item = await this.prisma.wishlistItem.findUnique({
      where: { id: wishlistId },
      include: { book: true }
    });

    if (!item) {
      throw new BadRequestException("Wishlist item not found");
    }

    if (item.userId !== userId) {
      throw new ForbiddenException("Wishlist item does not belong to current user");
    }

    const shelf = await this.prisma.shelf.findUnique({ where: { id: dto.shelfId } });
    if (!shelf || shelf.userId !== userId) {
      throw new BadRequestException("Shelf not found");
    }

    if (dto.row > shelf.rows || dto.column > shelf.columns) {
      throw new BadRequestException("Selected position is outside the shelf");
    }

    return this.prisma.$transaction(async (tx: any) => {
      const owned = await tx.userBook.upsert({
        where: {
          userId_bookId_status: {
            userId,
            bookId: item.bookId,
            status: "OWNED"
          }
        },
        update: {},
        create: {
          userId,
          bookId: item.bookId,
          status: "OWNED"
        }
      });

      await tx.shelfSlot.deleteMany({
        where: { userBookId: owned.id }
      });

      await tx.shelfSlot.upsert({
        where: {
          shelfId_row_column: {
            shelfId: dto.shelfId,
            row: dto.row,
            column: dto.column
          }
        },
        update: {
          userBookId: owned.id
        },
        create: {
          shelfId: dto.shelfId,
          userBookId: owned.id,
          row: dto.row,
          column: dto.column
        }
      });

      await tx.wishlistItem.delete({
        where: { id: wishlistId }
      });

      return tx.userBook.findUnique({
        where: { id: owned.id },
        include: {
          book: true,
          slot: {
            include: {
              shelf: true
            }
          }
        }
      });
    });
  }
}
