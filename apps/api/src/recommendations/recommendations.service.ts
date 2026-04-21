import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma.service";

@Injectable()
export class RecommendationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const ownedBooks = await this.prisma.userBook.findMany({
      where: { userId, status: "OWNED" },
      include: { book: true }
    });

    const topCategories = ownedBooks
      .flatMap((entry: { book: { categoriesText: string } }) => {
        try {
          return JSON.parse(entry.book.categoriesText);
        } catch {
          return [];
        }
      })
      .slice(0, 3);

    const topAuthors = ownedBooks
      .flatMap((entry: { book: { authorsText: string } }) => {
        try {
          return JSON.parse(entry.book.authorsText);
        } catch {
          return [];
        }
      })
      .slice(0, 3);

    return {
      seedAuthors: topAuthors,
      seedCategories: topCategories,
      suggestions: [
        {
          title: "You can later replace this with a recommendation engine",
          reason: "Current recommendations are lightweight and affinity-based"
        }
      ]
    };
  }
}
