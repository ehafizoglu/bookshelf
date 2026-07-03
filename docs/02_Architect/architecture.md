# BookShelve Architecture

## Product Shape

BookShelve is designed as a mobile-first system with a NestJS API, PostgreSQL persistence, and an Expo React Native client. The primary user journey begins with barcode scanning, branches into fast ownership detection, and lands in either shelf placement or wishlist capture.

## Service Boundaries

- `Auth`: email/password sign-up and JWT access tokens.
- `Books`: canonical book records, external metadata enrichment, duplicate prevention.
- `Scan`: barcode lookup, ownership check, external fallback search.
- `Shelves`: user-defined shelves, grid layout, exact book placement, drag-and-drop persistence.
- `Wishlist`: desired books, conversion into owned copies.
- `Recommendations`: simple genre/author affinity recommendations, designed to be replaceable later with ML or third-party services.

## Data Flow

1. Mobile app scans ISBN/barcode with camera.
2. API checks whether the ISBN exists in the user collection.
3. If found, API returns ownership state and exact location.
4. If not found, API queries Google Books/Open Library and normalizes metadata.
5. User saves the title either to a shelf position or the wishlist.
6. Shelf layout is stored as exact row/column coordinates and reconstructed client-side.

## Scalability Notes

- PostgreSQL schema is normalized around `Book`, `UserBook`, `Shelf`, and `ShelfSlot`.
- Search-critical fields (`isbn13`, `normalizedTitle`, `normalizedAuthor`) are indexed.
- External lookup logic is isolated behind `ExternalBooksService`.
- Cover image URLs are cacheable and can later be fronted by a CDN without changing API contracts.
- Offline support is enabled by keeping client state in Zustand and persisting drafts locally before sync.
