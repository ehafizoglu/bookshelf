# BookShelve

BookShelve is a mobile-first bookshelf management application designed around one key behavior: scan a book and instantly know whether you already own it, where it lives, or whether it should go onto a wishlist instead.

This repository contains:

- a NestJS backend API with JWT auth, Swagger docs, Prisma schema, PostgreSQL support, and external book lookup integration
- an Expo React Native mobile client with a realistic bookshelf visual direction and the main product flows scaffolded
- deployment and onboarding assets including Docker Compose, CI, seed data, and architecture documentation

## Architecture Overview

### Frontend

- Expo React Native for mobile-first delivery
- React Navigation for core app sections
- TanStack Query for server state
- Zustand for lightweight client session state
- Wood-toned visual design to evoke a physical bookshelf instead of a generic utility app

### Backend

- NestJS REST API
- Prisma ORM on PostgreSQL
- JWT authentication
- Swagger at `/api/docs`
- External metadata lookup through Google Books and Open Library

### Key Product Flows

1. User scans an ISBN.
2. API checks local ownership state first.
3. If owned, the app shows the exact shelf, row, and column.
4. If not owned, the API enriches metadata from external sources.
5. User either adds the book directly to a shelf or saves it to the wishlist.
6. Wishlist items can be converted into owned shelf placements after purchase.

## Database Schema Design

The schema is located at [apps/api/prisma/schema.prisma](/home/engin/Documents/Try1/apps/api/prisma/schema.prisma).

### Main entities

- `User`: account and authentication
- `Book`: canonical metadata record
- `UserBook`: user-to-book ownership relation
- `Shelf`: named shelf with configurable rows and columns
- `ShelfSlot`: exact grid location for an owned book
- `WishlistItem`: desired books and purchase intent

### Important constraints

- unique ISBNs when available
- unique owned-book relationship per user
- unique shelf slot coordinates per shelf
- unique wishlist entry per user and book

More detail is in [docs/database-schema.md](/home/engin/Documents/Try1/docs/database-schema.md).

## API Endpoints

The API is documented in Swagger once the backend is running, and the route overview lives in [docs/api-overview.md](/home/engin/Documents/Try1/docs/api-overview.md).

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`

### Books

- `GET /api/books`
- `GET /api/books/search`
- `POST /api/books`

### Scan

- `POST /api/scan/isbn`
- `GET /api/scan/search`

### Shelves

- `GET /api/shelves`
- `POST /api/shelves`
- `PATCH /api/shelves/:shelfId/layout`

### Wishlist

- `GET /api/wishlist`
- `POST /api/wishlist`
- `POST /api/wishlist/:wishlistId/purchase`

### Recommendations

- `GET /api/recommendations`

## UI/UX Structure

The mobile app is organized into five tabs:

- `Shelves`: realistic bookshelf overview with visual shelf rows and book spines
- `Auth`: login/register entry that matches the backend JWT flow
- `Scan`: primary entry point for barcode lookup and ownership check
- `Find`: title, author, and ISBN search with exact placement highlighting
- `Wishlist`: books to buy and a future purchase-conversion flow
- `Edit`: shelf arrangement workflow for drag-and-drop persistence

The core UI files are:

- [App.tsx](/home/engin/Documents/Try1/apps/mobile/App.tsx)
- [root-navigator.tsx](/home/engin/Documents/Try1/apps/mobile/src/navigation/root-navigator.tsx)
- [home-screen.tsx](/home/engin/Documents/Try1/apps/mobile/src/screens/home-screen.tsx)
- [scan-screen.tsx](/home/engin/Documents/Try1/apps/mobile/src/screens/scan-screen.tsx)
- [finder-screen.tsx](/home/engin/Documents/Try1/apps/mobile/src/screens/finder-screen.tsx)
- [bookshelf-grid.tsx](/home/engin/Documents/Try1/apps/mobile/src/components/bookshelf-grid.tsx)

## Critical Starter Code Snippets

### Ownership check flow

See [scan.service.ts](/home/engin/Documents/Try1/apps/api/src/scan/scan.service.ts).

```ts
async scanIsbn(userId: string, isbn: string) {
  const owned = await this.booksService.findByIsbnInCollection(userId, isbn);

  if (owned) {
    return {
      status: "owned",
      book: owned.book,
      location: owned.slot
        ? {
            shelfId: owned.slot.shelfId,
            shelfName: owned.slot.shelf.name,
            row: owned.slot.row,
            column: owned.slot.column
          }
        : null
    };
  }

  const external = await this.externalBooksService.findByIsbn(isbn);
  return external
    ? { status: "not-owned", book: external, location: null }
    : { status: "not-found", book: null, location: null };
}
```

### Exact shelf placement persistence

See [shelves.service.ts](/home/engin/Documents/Try1/apps/api/src/shelves/shelves.service.ts).

```ts
await this.prisma.$transaction([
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
```

### Visual bookshelf rendering

See [bookshelf-grid.tsx](/home/engin/Documents/Try1/apps/mobile/src/components/bookshelf-grid.tsx).

```tsx
{Array.from({ length: shelf.rows }).map((_, rowIndex) => (
  <View key={rowIndex} style={styles.row}>
    {Array.from({ length: shelf.columns }).map((__, columnIndex) => {
      const key = `${rowIndex + 1}:${columnIndex + 1}`;
      const slot = slotMap.get(key);

      return (
        <View key={key} style={styles.cell}>
          {slot ? (
            <BookSpine
              title={slot.userBook.book.title}
              author={slot.userBook.book.authors[0] ?? "Unknown"}
            />
          ) : (
            <View style={styles.emptySlot} />
          )}
        </View>
      );
    })}
  </View>
))}
```

## Step-by-Step Implementation Plan

The expanded plan lives in [docs/implementation-plan.md](/home/engin/Documents/Try1/docs/implementation-plan.md).

1. Install Node.js 20+ and npm.
2. Copy root and app-specific env files from the provided examples.
3. Start PostgreSQL with Docker Compose.
4. Install dependencies from the repository root.
5. Generate Prisma client and run migrations.
6. Seed demo data.
7. Start the API and mobile app.
8. Replace the demo client session bootstrap with the real login/register flow.
9. Integrate live camera scanning in the scan screen.
10. Add offline storage and drag-and-drop interactions for production polish.

## Local Setup

### Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- Docker

### Start Postgres

```bash
docker compose up -d
```

If Docker is unavailable locally, the repo can also run in a lightweight development mode with SQLite by using the provided `DATABASE_URL` in `.env` and `apps/api/.env`.

### Install dependencies

```bash
npm install
```

### Backend setup

```bash
cp apps/api/.env.example apps/api/.env
cp .env.example .env
npm --workspace apps/api run prisma:generate
npx prisma db push --schema apps/api/prisma/schema.prisma
npm --workspace apps/api run prisma:seed
npm --workspace apps/api run start:dev
```

Swagger will be available at `http://localhost:3000/api/docs`.

### Mobile setup

```bash
cp apps/mobile/.env.example apps/mobile/.env
npm --workspace apps/mobile run start
```

## Deployment Readiness

- PostgreSQL is containerized with Docker Compose at the repo root.
- CI is configured in [ci.yml](/home/engin/Documents/Try1/.github/workflows/ci.yml).
- API containerization is scaffolded in [Dockerfile](/home/engin/Documents/Try1/apps/api/Dockerfile).
- Prisma seed data is included in [seed.ts](/home/engin/Documents/Try1/apps/api/prisma/seed.ts).

## Testing

- API test placeholder: [books.service.spec.ts](/home/engin/Documents/Try1/apps/api/test/books.service.spec.ts)
- Mobile test placeholder: [placeholder.test.ts](/home/engin/Documents/Try1/apps/mobile/src/screens/__tests__/placeholder.test.ts)

The environment I worked in does not have Node.js or npm installed, so I could not run the build, Prisma generation, or test suite locally here. The codebase is structured to run once the JavaScript toolchain is available.
