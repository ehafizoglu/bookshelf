# Database Schema

## Core Tables

### `User`
- Identity and authentication record.

### `Book`
- Canonical metadata for a title.
- Stores normalized title and author fields for fast duplicate detection and search.

### `UserBook`
- Connects a user to a canonical book.
- Distinguishes `OWNED` from `WISHLIST` at the ownership layer.

### `Shelf`
- Represents a named physical or virtual shelf with configurable `rows` and `columns`.

### `ShelfSlot`
- Stores exact book placement by `row` and `column`.
- Guarantees one book per slot and one slot per owned copy.

### `WishlistItem`
- Stores buying intent, priority, notes, and origin context such as a bookstore name.

## Key Constraints

- `Book.isbn13` and `Book.isbn10` are unique when present.
- `UserBook(userId, bookId, status)` prevents duplicate ownership entries.
- `ShelfSlot(shelfId, row, column)` enforces exact placement uniqueness.
- `WishlistItem(userId, bookId)` prevents duplicate wishlist entries.

## Why This Shape Works

- It keeps book metadata reusable across owned and wished records.
- It lets shelf layout evolve independently of the underlying book entity.
- It supports fast ownership checks during scan flows with direct ISBN indexes.
