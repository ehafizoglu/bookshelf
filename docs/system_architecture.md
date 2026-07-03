---
project: "bookshelf"
role: "Architect"
last_updated: 2026-07-02
tags:
  - role/architect
  - architecture
  - database
---

# 📐 Solution Architect: System Architecture & Design

◀️ Back to [[00_Project_Hub]] | Requirements: [[business_requirements]]

This document outlines the technical design, data schema, system interactions, and architectural decisions.

---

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


## 🛠️ Technology Stack & Decisions

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | React / Next.js | Server-side rendering, dynamic Routing, performance. |
| **Backend** | Node.js / Express | Fast execution, unified language, rich package ecosystem. |
| **Database** | PostgreSQL | Relational consistency, rich JSON data types. |
| **Styling** | Vanilla CSS | Custom design systems, zero compilation baggage. |

---

## 🏗️ System Components Diagram
*Visual representation of how modules communicate.*

```mermaid
graph TD
    User([User Browser]) -->|HTTPS| Frontend[Next.js App]
    Frontend -->|REST API| Backend[Express API Server]
    Backend -->|SQL Query| DB[(PostgreSQL Database)]
    Backend -->|SMTP| MailService[SendGrid Email API]
```

---

## 🗄️ Data Model / Entity Relationship Diagram (ERD)
*Define tables, fields, types, and relations.*

```mermaid
erDiagram
    USERS {
        uuid id PK
        string email UK
        string password_hash
        timestamp created_at
    }
    PROJECTS {
        uuid id PK
        uuid owner_id FK
        string name
        string description
        timestamp created_at
    }
    USERS ||--o{ PROJECTS : "owns"
```

---

## 🔌 API Contracts (Endpoints)
*Interface specs for frontend-backend communication.*

### `POST /api/v1/auth/login`
- **Description**: Authenticate user and issue JWT.
- **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "securepassword123"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "a1b2c3d4...",
      "email": "user@example.com"
  }
  ```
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

---



## 🪵 Architectural Decision Records (ADR)
*Log of key architecture decisions to prevent backtracking.*

### ADR-01: Use JWT for Session Management
- **Status**: `Accepted`
- **Context**: We need stateless session verification for performance and scalability.
- **Decision**: Authenticate via JWT, store token in HTTP-only cookies to prevent XSS.
- **Consequences**: No server-side session lookup needed, but token revocation requires blacklisting.
