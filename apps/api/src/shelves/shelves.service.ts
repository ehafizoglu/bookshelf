import {
  BadRequestException,
  ForbiddenException,
  Injectable
} from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { CreateShelfDto } from "./dto/create-shelf.dto";
import { PlaceBookDto } from "./dto/place-book.dto";
import { UpdateShelfLayoutDto } from "./dto/update-shelf-layout.dto";
import { UpdateShelfDto } from "./dto/update-shelf.dto";

@Injectable()
export class ShelvesService {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: string, dto: CreateShelfDto) {
    return this.prisma.shelf.create({
      data: {
        userId,
        ...dto,
        columns: dto.columns ?? 1
      }
    });
  }

  async update(userId: string, shelfId: string, dto: UpdateShelfDto) {
    const shelf = await this.prisma.shelf.findUnique({
      where: { id: shelfId },
      include: {
        slots: {
          select: {
            row: true,
            column: true
          }
        }
      }
    });

    if (!shelf) {
      throw new BadRequestException("Shelf not found");
    }

    if (shelf.userId !== userId) {
      throw new ForbiddenException("Shelf does not belong to current user");
    }

    const nextRows = dto.rows ?? shelf.rows;

    const invalidPlacement = shelf.slots.some((slot) => slot.row > nextRows);

    if (invalidPlacement) {
      throw new BadRequestException(
        "Cannot shrink shelf below existing placed book positions"
      );
    }

    return this.prisma.shelf.update({
      where: { id: shelfId },
      data: {
        name: dto.name,
        room: dto.room,
        rows: dto.rows
      }
    });
  }

  async remove(userId: string, shelfId: string) {
    const shelf = await this.prisma.shelf.findUnique({ where: { id: shelfId } });

    if (!shelf) {
      throw new BadRequestException("Shelf not found");
    }

    if (shelf.userId !== userId) {
      throw new ForbiddenException("Shelf does not belong to current user");
    }

    await this.prisma.shelf.delete({ where: { id: shelfId } });

    return { success: true };
  }

  async place(userId: string, shelfId: string, dto: PlaceBookDto) {
    const shelf = await this.prisma.shelf.findUnique({ where: { id: shelfId } });

    if (!shelf) {
      throw new BadRequestException("Shelf not found");
    }

    if (shelf.userId !== userId) {
      throw new ForbiddenException("Shelf does not belong to current user");
    }

    if (dto.row > shelf.rows) {
      throw new BadRequestException("Placement exceeds shelf dimensions");
    }

    const userBook = await this.prisma.userBook.findUnique({
      where: { id: dto.userBookId },
      include: {
        slot: true
      }
    });

    if (!userBook || userBook.userId !== userId || userBook.status !== "OWNED") {
      throw new BadRequestException("Book not found in current user's collection");
    }

    const rowSlots = await this.prisma.shelfSlot.findMany({
      where: {
        shelfId,
        row: dto.row
      },
      select: {
        column: true,
        userBookId: true
      }
    });

    const targetColumn =
      dto.column ??
      rowSlots
        .filter((slot) => slot.userBookId !== userBook.id)
        .reduce((max, slot) => Math.max(max, slot.column), 0) + 1;

    const conflict = await this.prisma.shelfSlot.findFirst({
      where: {
        shelfId,
        row: dto.row,
        column: targetColumn,
        userBookId: {
          not: userBook.id
        }
      },
      include: {
        userBook: {
          include: {
            book: {
              select: {
                title: true
              }
            }
          }
        }
      }
    });

    if (dto.column !== undefined && conflict && !dto.allowReplace) {
      throw new BadRequestException({
        code: "SLOT_OCCUPIED",
        message: `Row ${dto.row}, column ${targetColumn} is occupied by \"${conflict.userBook.book.title}\".`,
        occupiedBy: {
          userBookId: conflict.userBookId,
          title: conflict.userBook.book.title
        }
      });
    }

    await this.prisma.$transaction(async (tx) => {
      if (userBook.slot) {
        await tx.shelfSlot.deleteMany({
          where: {
            userBookId: userBook.id
          }
        });
      }

      if (conflict) {
        await tx.shelfSlot.delete({
          where: {
            shelfId_row_column: {
              shelfId,
              row: dto.row,
              column: targetColumn
            }
          }
        });
      }

      await tx.shelfSlot.create({
        data: {
          shelfId,
          userBookId: userBook.id,
          row: dto.row,
          column: targetColumn,
          orientation: dto.orientation ?? "spine"
        }
      });
    });

    return this.prisma.shelf.findUnique({
      where: { id: shelfId },
      include: {
        slots: {
          include: {
            userBook: {
              include: {
                book: true
              }
            }
          },
          orderBy: [{ row: "asc" }, { column: "asc" }]
        }
      }
    });
  }

  async removeSlot(userId: string, shelfId: string, userBookId: string) {
    const shelf = await this.prisma.shelf.findUnique({ where: { id: shelfId } });

    if (!shelf) {
      throw new BadRequestException("Shelf not found");
    }

    if (shelf.userId !== userId) {
      throw new ForbiddenException("Shelf does not belong to current user");
    }

    const slot = await this.prisma.shelfSlot.findFirst({
      where: {
        shelfId,
        userBookId
      }
    });

    if (!slot) {
      throw new BadRequestException("Book is not placed on this shelf");
    }

    await this.prisma.shelfSlot.delete({
      where: {
        shelfId_row_column: {
          shelfId,
          row: slot.row,
          column: slot.column
        }
      }
    });

    return this.prisma.shelf.findUnique({
      where: { id: shelfId },
      include: {
        slots: {
          include: {
            userBook: {
              include: {
                book: true
              }
            }
          },
          orderBy: [{ row: "asc" }, { column: "asc" }]
        }
      }
    });
  }

  list(userId: string) {
    return this.prisma.shelf.findMany({
      where: { userId },
      include: {
        slots: {
          include: {
            userBook: {
              include: {
                book: true
              }
            }
          },
          orderBy: [{ row: "asc" }, { column: "asc" }]
        }
      },
      orderBy: { createdAt: "asc" }
    });
  }

  async updateLayout(userId: string, shelfId: string, dto: UpdateShelfLayoutDto) {
    const shelf = await this.prisma.shelf.findUnique({ where: { id: shelfId } });

    if (!shelf) {
      throw new BadRequestException("Shelf not found");
    }

    if (shelf.userId !== userId) {
      throw new ForbiddenException("Shelf does not belong to current user");
    }

    const seenPositions = new Set<string>();
    const userBookIds = dto.placements.map((placement) => placement.userBookId);

    const ownedBooks = await this.prisma.userBook.findMany({
      where: {
        id: { in: userBookIds },
        userId,
        status: "OWNED"
      },
      select: { id: true }
    });

    if (ownedBooks.length !== userBookIds.length) {
      throw new BadRequestException("One or more books do not belong to this user");
    }

    for (const placement of dto.placements) {
      if (placement.row > shelf.rows) {
        throw new BadRequestException("Placement exceeds shelf dimensions");
      }

      const key = `${placement.row}:${placement.column}`;
      if (seenPositions.has(key)) {
        throw new BadRequestException("Duplicate row/column placement");
      }
      seenPositions.add(key);
    }

    await this.prisma.$transaction([
      this.prisma.shelfSlot.deleteMany({
        where: {
          userBookId: { in: userBookIds }
        }
      }),
      this.prisma.shelfSlot.deleteMany({ where: { shelfId } }),
      ...dto.placements.map((placement) =>
        this.prisma.shelfSlot.create({
          data: {
            shelfId,
            userBookId: placement.userBookId,
            row: placement.row,
            column: placement.column,
            orientation: placement.orientation
          }
        })
      )
    ]);

    return this.prisma.shelf.findUnique({
      where: { id: shelfId },
      include: {
        slots: {
          include: {
            userBook: {
              include: {
                book: true
              }
            }
          },
          orderBy: [{ row: "asc" }, { column: "asc" }]
        }
      }
    });
  }
}
