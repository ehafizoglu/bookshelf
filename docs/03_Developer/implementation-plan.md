# Implementation Plan

1. Stand up infrastructure:
   - Start PostgreSQL with Docker Compose.
   - Install dependencies and generate Prisma client.
   - Run Prisma migrations and seed demo data.
2. Ship backend MVP:
   - Auth and JWT.
   - Scan lookup with Google Books and Open Library fallbacks.
   - Shelf CRUD and exact slot persistence.
   - Wishlist to owned conversion.
3. Ship mobile MVP:
   - Visual shelf home.
   - Barcode scan entry point.
   - Finder with highlight.
   - Wishlist and purchase flow.
4. Add polish:
   - Camera scanning integration.
   - Offline draft persistence and sync queue.
   - Image caching for covers.
   - Recommendation service upgrade.
5. Production hardening:
   - Add request logging, rate limits, and refresh tokens.
   - Add integration tests against Postgres.
   - Add telemetry and crash reporting.
