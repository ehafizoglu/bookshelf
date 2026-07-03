# API Overview

## Main Routes

- `POST /auth/register`
- `POST /auth/login`
- `GET /books`
- `GET /books/search`
- `POST /books`
- `POST /scan/isbn`
- `GET /shelves`
- `POST /shelves`
- `PATCH /shelves/:shelfId/layout`
- `POST /wishlist`
- `POST /wishlist/:wishlistId/purchase`

## Response Design

The API returns normalized DTOs for book metadata and a dedicated ownership payload for scanning:

```json
{
  "status": "owned",
  "book": {
    "id": "book_123",
    "title": "The Pragmatic Programmer",
    "authors": ["Andrew Hunt", "David Thomas"],
    "isbn13": "9780201616224"
  },
  "location": {
    "shelfId": "shelf_456",
    "shelfName": "Office",
    "row": 1,
    "column": 4
  }
}
```

## Authentication

Protected routes accept a bearer token issued by the auth module. Tokens include `sub` and `email` claims.
