# System Architecture

This document details the high-level technical architecture, component boundaries, end-to-end type safety mechanisms, and authentication model for **Simple Library**.

---

## 1. High-Level Architecture Overview

Simple Library is architected as a modern, decoupled full-stack monorepo consisting of:
- **Frontend (`fe/`)**: A client-side Single Page Application (SPA) built with Vite 8, React 19, TanStack Router (file-based), TanStack Query v5, TanStack Table v9, and Tailwind CSS v4 with Shadcn UI primitives.
- **Backend (`be/`)**: A high-performance REST/RPC web server powered by the Bun runtime, Hono v4 web framework, Drizzle ORM, and PostgreSQL.
- **Shared Type Layer**: Zero code-generation end-to-end type safety connecting frontend API calls directly to backend route definitions via Hono's RPC client (`hc<AppType>`).

```mermaid
flowchart TD
    subgraph Client ["Frontend (fe/) — Port 3001"]
        Landing["Public Landing Page (/)"]
        AuthPages["Auth Pages (/login, /register)"]
        subgraph DashboardLayout ["Authenticated Layout (/_auth)"]
            Header["AppHeader & User Menu"]
            Dashboard["Patron Catalog (/dashboard)"]
            Analytics["Analytics & Reading Insights (/dashboard/analytics)"]
            Profile["Profile & Settings (/dashboard/profile)"]
            Borrowing["My Loans (/dashboard/borrowing)"]
            AdminLayout["Admin Guard (/_auth/dashboard/admin)"]
            AdminBooks["Manage Books (/dashboard/admin/books)"]
            AdminBorrowings["Manage Loans (/dashboard/admin/borrowings)"]
            AdminUsers["Patron Directory (/dashboard/admin/users)"]
        end
        HonoClient["Hono RPC Client (hc<AppType>)"]
    end

    subgraph Server ["Backend (be/) — Port 3000"]
        HonoApp["Hono Application Entry (src/index.ts)"]
        AuthMiddleware["Auth & Admin Guards (middlewares/auth.ts)"]
        ValidationMiddleware["Zod Validation Middlewares"]
        
        subgraph Routes ["Route Modules"]
            AuthRoute["/auth/* (Auth.js)"]
            BooksRoute["/books/*"]
            BorrowingsRoute["/borrowings/*"]
            UsersRoute["/users/*"]
            StatsRoute["/stats/*"]
        end

        subgraph Services ["Domain Services & Transactions"]
            BooksService["Books Service"]
            BorrowingsService["Borrowings Service"]
            UsersService["Users Service"]
            StatsService["Stats & Intelligence Service"]
        end

        ErrorHandler["Uniform Error Handler (app.onError)"]
    end

    subgraph Database ["PostgreSQL"]
        UsersTable[(users)]
        AccountsTable[(accounts)]
        BooksTable[(books)]
        BorrowingsTable[(borrowings)]
    end

    Client -->|HTTP / JSON / Cookies| Server
    HonoClient -.->|Shared Type-Only Import| HonoApp
    HonoApp --> AuthMiddleware
    AuthMiddleware --> ValidationMiddleware
    ValidationMiddleware --> Routes
    Routes --> Services
    Services -->|Drizzle ORM Queries & Transactions| Database
    ErrorHandler -.->|Uniform Error Response| Client
```

---

## 2. Directory Layout & Module Responsibilities

```text
simple-library/
├── README.md                  # High-level portfolio showcase & system overview
├── AGENTS.md                  # Contributor & AI agent operational conventions
├── docs/                      # Technical documentation
│   ├── ARCHITECTURE.md        # Technical architecture, patterns & type safety (this file)
│   ├── DATA_FLOWS.md          # State machines, sequence diagrams & concurrency math
│   ├── API_REFERENCE.md       # Complete REST & RPC contracts and schemas
│   └── DEVELOPMENT_GUIDE.md   # Setup, seeding, test suite & conventions
├── fe/                        # Frontend application (Vite + React 19 + TypeScript)
│   ├── src/
│   │   ├── main.tsx           # Application entrypoint & DOM mount
│   │   ├── router.tsx         # TanStack Router instance & QueryClient binding
│   │   ├── routeTree.gen.ts   # Auto-generated file-based route tree
│   │   ├── styles.css         # Tailwind CSS v4 `@theme` configuration
│   │   ├── data.ts            # Domain types, mock data, and status enums
│   │   ├── components/        # Reusable domain & data table components
│   │   │   ├── app-header.tsx             # Sticky top navigation bar & user profile menu
│   │   │   ├── book-table.tsx             # Patron catalog table
│   │   │   ├── admin-borrowing-table.tsx  # Circulation desk table
│   │   │   ├── app-sidebar.tsx            # Preserved sidebar navigation [Blueprint]
│   │   │   └── ui/                        # Shadcn UI primitives backed by Base UI
│   │   ├── lib/
│   │   │   ├── backend.ts     # Hono RPC client instance (hc<AppType>)
│   │   │   ├── env.ts         # Runtime environment validation (Zod)
│   │   │   ├── query.ts       # QueryOptions factories for React Query
│   │   │   └── utils.ts       # Styling utilities & formatters
│   │   └── routes/            # File-based routes
│   │       ├── __root.tsx     # Root route (QueryClientProvider, TanStack Devtools)
│   │       ├── index.tsx      # Public introduction & library landing page (/)
│   │       ├── login.tsx      # Patron & staff login (/login)
│   │       ├── register.tsx   # Patron self-registration (/register)
│   │       ├── _auth.tsx      # Authenticated layout guard & sidebar wrapper
│   │       └── _auth/dashboard/
│   │           ├── index.tsx              # Patron catalog & search (/dashboard)
│   │           ├── borrowing.tsx          # Patron active & past loans (/dashboard/borrowing)
│   │           ├── admin.tsx              # Admin layout guard (role === 1)
│   │           └── admin/                 # Admin management routes
└── be/                        # Backend application (Bun + Hono + Drizzle ORM)
    ├── tests/                 # Native Bun integration & unit test suites (91 tests)
    │   ├── routes/            # Route integration tests
    │   └── services/          # Domain service unit tests
    └── src/
        ├── index.ts           # Hono application entrypoint & AppType export
        ├── env.ts             # Backend environment validation
        ├── db/                # Drizzle ORM schema, connection, and seed scripts
        ├── routes/            # Modular route controllers
        ├── services/          # Business logic & atomic database transactions
        ├── middlewares/       # Auth guards and Zod request validation
        ├── validation-schema/ # Zod request & query validation schemas
        └── exceptions/        # Domain exception hierarchy (BaseError)
```

---

## 3. End-to-End RPC Type Safety

Unlike traditional REST architectures that require external Swagger/OpenAPI generators or GraphQL compilation, Simple Library utilizes Hono's RPC client (`hc<AppType>`).

### How It Works

1. **Route Chaining**: In `be/src/index.ts`, all route modules are chained on the root Hono app:
   ```ts
   const routes = app
     .route("/books", booksRouter)
     .route("/borrowings", borrowingsRouter)
     .route("/users", usersRouter)
     .route("/auth", authRouter);

   export type AppType = typeof routes;
   ```
2. **Type-Only Import**: The frontend imports `AppType` as a type-only import via the path alias `#backend/*`:
   ```ts
   // fe/src/lib/backend.ts
   import type { AppType } from "#backend/index.ts";
   import { hc } from "hono/client";

   export const backend = hc<AppType>(env.VITE_BACKEND_URL, {
     init: { credentials: "include" },
   });
   ```
3. **Zero Runtime Leakage**: Because `AppType` is imported strictly via `import type`, bundlers (Vite/Rolldown) strip the import completely during compilation. The frontend receives full auto-completion, parameter validation, and response typing with zero runtime overhead or code generation steps.

---

## 4. Authentication & Role-Based Access Control (RBAC)

Authentication is handled via **Auth.js** (`@hono/auth-js` on the backend, `@hono/auth-js/react` on the frontend) backed by PostgreSQL session and account adapters.

### User Roles
- **Standard Patron (`role: 0`)**: Can browse catalog, place borrow requests, cancel pending requests, and extend active loans (+7 days).
- **Library Admin / Staff (`role: 1`)**: Full administrative access, including book inventory editing, circulation desk state transitions (pickup, return, reject), and user account inspection.

```mermaid
sequenceDiagram
    autonumber
    actor Patron
    participant Frontend as Frontend (fe/)
    participant AuthGuard as authGuard()
    participant AdminGuard as adminGuard()
    participant Controller as Route Controller
    participant DB as PostgreSQL

    Patron->>Frontend: Access /dashboard/admin/books
    Frontend->>Frontend: Verify local session role === 1
    alt Non-Admin Patron
        Frontend-->>Patron: Redirect to /dashboard
    else Admin Patron
        Frontend->>AuthGuard: GET /books (Cookie: authjs.session-token)
        AuthGuard->>DB: Verify session token & lookup user
        alt Unauthenticated
            AuthGuard-->>Frontend: 401 Unauthorized
        else Authenticated
            AuthGuard->>AdminGuard: Attach c.set("currentUser", user)
            AdminGuard->>AdminGuard: Verify user.role === 1
            alt Role !== 1 (Patron)
                AdminGuard-->>Frontend: 403 Forbidden
            else Role === 1 (Admin)
                AdminGuard->>Controller: Forward request
                Controller->>DB: Execute query
                DB-->>Controller: Return data
                Controller-->>Frontend: 200 OK (Data payload)
            end
        end
    end
```

---

## 5. Unified Error Hierarchy

All domain exceptions inherit from a centralized `BaseError` in `be/src/exceptions/base.ts`:

| Exception Class | HTTP Status | Description |
| :--- | :---: | :--- |
| `InvalidRequestError` | 400 | Validation errors or malformed input payloads. |
| `UnauthorizedError` | 401 | Missing, invalid, or expired session token. |
| `ForbiddenError` | 403 | Attempting an administrative operation without `role: 1`. |
| `NotFoundError` | 404 | Requested entity (book, borrowing, user) does not exist. |
| `ConflictError` | 409 | Business rule violations (e.g. zero copies, overdue block, renewal limit). |

Hono's `app.onError` captures all unhandled and domain exceptions, formatting them into a structured JSON payload:

```json
{
  "error": {
    "name": "ConflictError",
    "message": "You have reached the maximum limit of 5 active borrowed books."
  }
}
```
