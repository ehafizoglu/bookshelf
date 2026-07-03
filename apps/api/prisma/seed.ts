import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("demo12345", 10);

  const user = await prisma.user.upsert({
    where: { email: "demo@bookshelve.app" },
    update: {},
    create: {
      email: "demo@bookshelve.app",
      name: "Demo Reader",
      passwordHash
    }
  });

  const book = await prisma.book.upsert({
    where: { isbn13: "9780132350884" },
    update: {},
    create: {
      title: "Clean Code",
      normalizedTitle: "clean code",
      authorsText: "[\"Robert C. Martin\"]",
      normalizedAuthor: "robert c. martin",
      isbn13: "9780132350884",
      publisher: "Prentice Hall",
      description: "A handbook of agile software craftsmanship.",
      coverImageUrl: "https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg",
      categoriesText: "[\"Software Engineering\"]",
      source: "seed"
    }
  });

  const userBook = await prisma.userBook.upsert({
    where: {
      userId_bookId_status: {
        userId: user.id,
        bookId: book.id,
        status: "OWNED"
      }
    },
    update: {},
    create: {
      userId: user.id,
      bookId: book.id,
      status: "OWNED"
    }
  });

  const shelf = await prisma.shelf.create({
    data: {
      userId: user.id,
      name: "Office",
      room: "Home Office",
      rows: 3,
      columns: 6
    }
  });

  await prisma.shelfSlot.create({
    data: {
      shelfId: shelf.id,
      userBookId: userBook.id,
      row: 1,
      column: 2
    }
  });
}

main()
  .catch(async (error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
