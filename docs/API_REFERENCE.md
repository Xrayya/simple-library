# API Reference

This document provides the complete REST & RPC interface specifications for **Simple Library**. All endpoints are served from `http://localhost:3000` (or configured `BACKEND_URL`).

---

## 1. General Principles

### Response Format
All API endpoints return standard JSON payloads directly without arbitrary wrapper envelopes:
- **Single Resources**: Returns the resource entity directly (e.g. `{ id: "...", title: "..." }`).
- **Paginated Collections**: Returns the collection with total count directly (e.g. `{ books: [...], totalBookCount: 42 }` or `{ borrowings: [...], totalBorrowingCount: 15 }`).

### Error Schema
All application and domain errors handled by `app.onError` return structured JSON payloads:

**Domain & HTTP Exceptions (`BaseError`, `HTTPException`):**
```json
{
  "error": {
    "name": "ConflictError",
    "message": "You have reached the maximum limit of 5 active borrowed books."
  }
}
```

**Validation Exceptions (`InvalidRequestError`):**
```json
{
  "error": {
    "name": "InvalidRequestError",
    "message": "Validation failed",
    "traces": [ ... ]
  }
}
```

**Unhandled Server Exceptions (500):**
```json
{
  "message": "Internal Server Error"
}
```

### Authentication Header / Cookie
Requests requiring authentication rely on the Auth.js session cookie (`authjs.session-token`) or `Authorization: Bearer <token>` automatically handled by the browser when `credentials: "include"` is set.

---

## 2. Books API (`/books`)

### `GET /books`
Retrieves a paginated list of catalog books with optional filtering and sorting.

- **Access**: Public
- **Query Parameters**:

| Parameter | Type | Default | Description |
| :--- | :---: | :---: | :--- |
| `searchString` | `string` | `""` | Filters by title or author (case-insensitive substring). |
| `category` | `string` | `""` | Filters by category (e.g. `"Software Engineering"`). |
| `availableOnly` | `boolean` | `false` | When `true`, returns only books with `availableCopies > 0`. |
| `pageIndex` | `integer` | `0` | Zero-indexed page number. |
| `pageSize` | `integer` | `10` | Number of items per page. |
| `sortBy` | `string` | `"title"` | Sort field (`"title"`, `"author"`, `"year"`, `"availableCopies"`). |
| `sortDirection` | `string` | `"asc"` | Sort order (`"asc"` or `"desc"`). |

---

### `GET /books/:bookId`
Retrieves detailed information for a specific book.

- **Access**: Public
- **Path Parameters**: `bookId` (UUID string)
- **Response Payload**:
  ```json
  {
    "id": "c138b32e-503a-4467-96a9-85882358823b",
    "title": "Clean Code",
    "author": "Robert C. Martin",
    "category": "Software Engineering",
    "isbn": "978-0132350884",
    "totalCopies": 5,
    "availableCopies": 3,
    "publishedYear": 2008,
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
  ```

---

### `POST /books`
Creates a new book in the library catalog.

- **Access**: Admin only (`role: 1`)
- **Body (`application/json`)**:
  ```json
  {
    "title": "Designing Data-Intensive Applications",
    "author": "Martin Kleppmann",
    "category": "Software Engineering",
    "isbn": "978-1449373320",
    "totalCopies": 4,
    "publishedYear": 2017
  }
  ```

---

### `PATCH /books/:bookId`
Updates book metadata or total copy inventory.

- **Access**: Admin only (`role: 1`)
- **Body (`application/json`)**: Any subset of `title`, `author`, `category`, `isbn`, `totalCopies`, `publishedYear`.
- **Constraint**: `totalCopies` cannot be set lower than currently loaned copies (`totalCopies - availableCopies`).

---

### `DELETE /books/:bookId`
Deletes a book from the catalog.

- **Access**: Admin only (`role: 1`)
- **Constraint**: Cannot delete a book that currently has active loans (`status IN (0, 1, 2, 4)`).

---

## 3. Borrowings API (`/borrowings`)

### `GET /borrowings/my`
Retrieves all active loans, pending requests, and borrowing history for the currently logged-in patron.

- **Access**: Authenticated patron (`authGuard()`)
- **Response Payload**: Array of `BorrowedBook` items with book details, `status`, `borrowedDate`, `dueDate`, `returnedDate`, and `renewalCount`.

---

### `POST /borrowings`
Requests checkout for a book. Atomically decrements `availableCopies`.

- **Access**: Authenticated patron (`authGuard()`)
- **Body (`application/json`)**:
  ```json
  {
    "bookId": "c138b32e-503a-4467-96a9-85882358823b"
  }
  ```
- **Constraints**:
  - Book must have `availableCopies > 0`.
  - Patron cannot hold more than 5 concurrent active loans (`MAX_ACTIVE_LOANS_PER_USER = 5`).
  - Patron cannot have any overdue books.
  - Patron cannot borrow the same book twice concurrently.

---

### `POST /borrowings/:borrowingId/cancel`
Allows a patron to cancel their own pending loan request before it is picked up.

- **Access**: Authenticated patron (`authGuard()`)
- **Path Parameters**: `borrowingId` (UUID string)
- **Effect**: Changes status from `Requested (0)` to `Rejected (5)` and atomically restores 1 copy to inventory.

---

### `POST /borrowings/:borrowingId/renew`
Extends an active loan by +7 days from its existing due date.

- **Access**: Authenticated patron (`authGuard()`)
- **Path Parameters**: `borrowingId` (UUID string)
- **Constraints**:
  - Record must have `status === 2 (Borrowed)`.
  - Cannot be overdue (`status === 4` or `dueDate < now`).
  - Patrons are capped at 1 renewal per loan (`renewalCount < 1`); admins have override rights.
  - Inventory count is untouched.

---

### `GET /borrowings`
Circulation desk management: returns all borrowing records across all patrons with search, status filtering, and sorting.

- **Access**: Admin only (`adminGuard()`)
- **Query Parameters**: `searchString`, `status`, `pageIndex`, `pageSize`, `sortBy`, `sortDirection`.

---

### `PATCH /borrowings/:borrowingId/status`
Circulation desk state transitions: allows librarians to update loan states.

- **Access**: Admin only (`adminGuard()`)
- **Body (`application/json`)**:
  ```json
  {
    "status": 2
  }
  ```
- **Valid Status Codes**:
  - `1`: Ready for Pick Up
  - `2`: Borrowed (sets `borrowedDate = now`, `dueDate = now + 7 days`)
  - `3`: Returned (sets `returnedDate = now`, restores 1 copy)
  - `5`: Rejected (restores 1 copy)

---

## 4. Users API (`/users`)

### `GET /users`
Retrieves a paginated list of all registered users with their active loan counts.

- **Access**: Admin only (`adminGuard()`)
- **Query Parameters**: `searchString` (name/email), `role`, `pageIndex`, `pageSize`, `sortBy`, `sortDirection`.

---

### `GET /users/:userId`
Retrieves a single user's profile and active borrowing statistics.

- **Access**: Admin only (`adminGuard()`)
- **Path Parameters**: `userId` (UUID string)
