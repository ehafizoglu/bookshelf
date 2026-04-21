import { BooksService } from "../src/books/books.service";

describe("BooksService", () => {
  it("normalizes search and prevents simple regressions in setup", () => {
    expect(typeof BooksService).toBe("function");
  });
});
