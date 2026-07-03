import { Shelf, WishlistItem } from "../../types/models";

export const demoShelves: Shelf[] = [
  {
    id: "shelf-office",
    name: "Office",
    room: "Home Office",
    rows: 2,
    columns: 5,
    slots: [
      {
        row: 1,
        column: 1,
        orientation: "spine",
        userBook: {
          id: "ub1",
          book: {
            title: "Clean Code",
            authors: ["Robert C. Martin"],
            isbn13: "9780132350884"
          }
        }
      },
      {
        row: 1,
        column: 2,
        orientation: "spine",
        userBook: {
          id: "ub2",
          book: {
            title: "Designing Data-Intensive Applications",
            authors: ["Martin Kleppmann"],
            isbn13: "9781449373320"
          }
        }
      },
      {
        row: 1,
        column: 3,
        orientation: "spine",
        userBook: {
          id: "ub3",
          book: {
            title: "The Pragmatic Programmer",
            authors: ["Andrew Hunt"],
            isbn13: "9780135957059"
          }
        }
      }
    ]
  }
];

export const demoWishlist: WishlistItem[] = [
  {
    id: "wish1",
    priority: 1,
    desiredFrom: "Indie bookstore",
    book: {
      title: "Refactoring",
      authors: ["Martin Fowler"],
      isbn13: "9780134757599"
    }
  },
  {
    id: "wish2",
    priority: 2,
    desiredFrom: "Airport shop",
    book: {
      title: "Atomic Habits",
      authors: ["James Clear"],
      isbn13: "9780735211292"
    }
  }
];
