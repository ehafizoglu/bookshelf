export type Book = {
  id?: string;
  title: string;
  authors: string[];
  isbn10?: string;
  isbn13?: string;
  publisher?: string;
  description?: string;
  coverImageUrl?: string;
  categories?: string[];
  pageCount?: number;
  publishedDate?: string;
  language?: string;
};

export type ShelfSlot = {
  id?: string;
  row: number;
  column: number;
  orientation: "spine" | "cover";
  userBook: {
    id: string;
    acquiredAt?: string;
    acquiredPrice?: number;
    acquiredFrom?: string;
    notes?: string;
    book: Book;
  };
};

export type Shelf = {
  id: string;
  name: string;
  room?: string;
  rows: number;
  columns: number;
  slots: ShelfSlot[];
};

export type WishlistItem = {
  id: string;
  priority: number;
  desiredFrom?: string;
  notes?: string;
  book: Book;
};
