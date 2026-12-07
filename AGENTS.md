# AGENTS.md — Simple Library

This document outlines the project direction, technical stack, directory layout, build/test scripts, and core architectural conventions for AI agents and human contributors working on **Simple Library**.

---

## 1. Project Context & Philosophy

- **Background**: Simple Library is an exploratory full-stack playground designed to rebuild coding confidence and explore agent-assisted development.
- **Direction**: Starts as a sandbox/exploration with an eye toward evolving into a portfolio-grade project.
- **Development Principles & Agent Collaboration**:
  - **Repeat & Confirm Before Acting**: Always restate the user's request and present your proposed plan before making code modifications or starting implementation.
  - **Direct & Simple First**: Keep solutions strictly focused on what was requested. Avoid premature abstractions or unnecessary refactoring; implement the most direct solution first.
  - **Propose & Confirm First**: Proactive ideas, improvements, and recommended optional additions are welcomed, but **always propose and confirm them with the user before implementing**. Never silently bundle unrequested changes.
  - **Do Not Install Dependencies or UI Primitives Autonomously**: When new libraries or Shadcn UI components are needed, provide a curated list with recommendations to the user and let the user install them.
  - **Do Not Commit Autonomously**: Never run `git commit` unless explicitly requested by the user.
  - **Rely on Shadcn UI over Custom CSS**: Prefer using official Shadcn UI primitives (`Card`, `Badge`, `Input`, `Skeleton`, `Select`, `Button`, `Collapsible`, etc.) rather than hand-rolling raw HTML elements with long manual Tailwind utility strings.
  - **Keep Pages Alive & Interactable**: Favor the simplest solution that keeps the page interactable over heavy architectural changes; never unmount interactive controls (like search inputs) during background queries or state transitions.
  - **Tag Non-Immediate / Blueprint Code with `// INFO:`**: Distinguish live, immediately-used code from fallbacks, legacy prototypes, or speculative templates. Always tag any preserved blueprint or fallback logic with `// INFO: [Just in case / Blueprint]` or `// INFO: [Legacy Sandbox / Blueprint]` so that contributors know it is not actively relied upon in runtime flows.
  - **Verification**: Verify every code change across both sides before completing tasks:
    - Frontend: `cd fe && bun run format && bun run lint && bun run build`
    - Backend: `cd be && bun test && bunx tsc --noEmit`

---

## 2. Tech Stack & Package Manager

- **Package Manager**: [Bun](https://bun.sh) (uses `bun.lock`).
- **Frontend Core (`fe/`)**:
  - Runtime & Bundler: Vite 8, React 19, TypeScript 6 (in bundler mode with `verbatimModuleSyntax`). Runs locally on `http://localhost:3001`.
  - Routing: `@tanstack/react-router` (file-based routing with `@tanstack/router-plugin/vite`).
  - Server State / Data Fetching: `@tanstack/react-query` v5.
  - API Client: `hono/client` (`hc<AppType>`) with end-to-end type safety shared with `be/`.
  - Forms: `@tanstack/react-form` (used for form state and validation).
  - Data Table: `@tanstack/react-table` v9 (manual pagination, sorting, and filtering).
  - Styling & UI: Tailwind CSS v4 (`@tailwindcss/vite`), Base UI (`@base-ui/react`), Shadcn UI components, and `lucide-react`.
- **Backend Core (`be/`)**:
  - Runtime: Bun. Runs locally on `http://localhost:3000`.
  - Web Framework: Hono v4.
  - Database & ORM: PostgreSQL with Drizzle ORM (`drizzle-orm`, `postgres` driver, `drizzle-kit`).
  - Authentication: Auth.js (`@hono/auth-js`, `@auth/drizzle-adapter`, Google OAuth provider).
  - Validation: Zod 4 with custom `BaseRequestSchema` and Hono validator factory.

---

## 3. Directory Layout

```text
simple-library/
├── README.md                  # High-level repo README
├── AGENTS.md                  # Agent instructions and project conventions (this file)
├── fe/                        # Frontend Vite + React application
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── components.json        # Shadcn UI configuration
│   └── src/
│       ├── main.tsx           # Application entrypoint & DOM mount
│       ├── router.tsx         # TanStack Router instance configuration
│       ├── routeTree.gen.ts    # Auto-generated route tree
│       ├── styles.css         # Tailwind v4 styles and CSS variables
│       ├── data.ts            # Mock data, models (Book, BookFilter, Borrowing), and resolvers
│       ├── hooks/             # Reusable React hooks (e.g. use-mobile.ts)
│       ├── lib/
│       │   ├── backend.ts     # Hono RPC client (hc<AppType>) connecting to backend
│       │   ├── env.ts         # Frontend runtime environment validation (Zod)
│       │   ├── query.ts       # React Query queryOptions factories
│       │   └── utils.ts       # Styling & classnames helpers (cn)
│       ├── components/        # Application-level components
│       │   ├── app-header.tsx             # Main application top navigation bar & user profile menu
│       │   ├── book-table.tsx             # Reusable book table (TanStack Table v9)
│       │   ├── admin-borrowing-table.tsx  # Reusable borrowing records table (TanStack Table v9)
│       │   ├── app-sidebar.tsx            # Preserved sidebar navigation component [Blueprint]
│       │   ├── nav-user.tsx               # Preserved sidebar user profile block [Blueprint]
│       │   └── ui/                        # Shadcn UI primitives (button, card, badge, skeleton, etc.)
│       └── routes/            # File-based routes
│           ├── __root.tsx     # Root route (QueryClientProvider, TanStack Devtools)
│           ├── index.tsx      # Public introduction & library landing page (/)
│           ├── login.tsx      # Patron and admin login (/login)
│           ├── register.tsx   # Patron self-registration (/register)
│           ├── _auth.tsx      # Authenticated layout with Sidebar & Inset
│           └── _auth/
│               └── dashboard/ # Authenticated management portal (/dashboard)
│                   ├── index.tsx              # Patron catalog table, search, & snapshot stats (/dashboard)
│                   ├── analytics.tsx          # Dedicated patron reading insights & admin circulation analytics (/dashboard/analytics)
│                   ├── profile.tsx            # Patron and staff profile & settings (/dashboard/profile)
│                   ├── borrowing.tsx          # Member's active and historical borrowed books view (/dashboard/borrowing)
│                   ├── admin.tsx              # Admin layout guard (redirects standard users)
│                   └── admin/
│                       ├── borrowings.tsx     # Admin borrowing approval and status management (/dashboard/admin/borrowings)
│                       ├── users/
│                       │   ├── index.tsx      # Admin users directory & active loan counts (/dashboard/admin/users)
│                       │   └── $userId.tsx    # Admin user profile and user borrowing history (/dashboard/admin/users/:userId)
│                       └── books/
│                           ├── index.tsx      # Admin book management & inventory table (/dashboard/admin/books)
│                           └── $bookId.tsx    # Admin book details, edit/delete, & borrowing history (/dashboard/admin/books/:bookId)
└── be/                        # Backend Hono + Drizzle ORM application
    ├── package.json
    ├── tsconfig.json
    ├── drizzle.config.ts      # Drizzle kit configuration for PostgreSQL
    ├── tests/                 # Integration and service test suites (bun:test)
    │   ├── routes/            # Route integration tests (books, borrowings, users, stats, auth)
    │   └── services/          # Service unit tests (books, borrowings)
    └── src/
        ├── index.ts           # Hono app entrypoint, middleware, route mounting, AppType export
        ├── env.ts             # Backend runtime environment validation (process.env)
        ├── db/
        │   ├── schema.ts      # Drizzle schema (users, accounts, books, borrowings, etc.)
        │   ├── db.ts          # Postgres connection & Drizzle instance
        │   └── seed.ts        # Database seeder script
        ├── routes/            # Route modules (books.ts, borrowings.ts, users.ts, stats.ts, auth.ts)
        ├── services/          # Business logic (books.ts, borrowings.ts, users.ts, stats.ts)
        ├── validation-schema/ # Zod request schemas (book.ts, borrowing.ts, user.ts, base.ts)
        ├── middlewares/       # Request validation & auth middlewares (authGuard, adminGuard)
        └── exceptions/        # Custom error classes (BaseError, NotFoundError, ConflictError, ForbiddenError)
```

---

## 4. Build, Lint & Development Scripts

### Frontend Scripts (`fe/`)

| Command                            | Purpose                                              |
| :--------------------------------- | :--------------------------------------------------- |
| `cd fe && bun run dev`             | Starts Vite dev server at `http://localhost:3001`    |
| `cd fe && bun run build`           | Compiles TypeScript and runs production Vite build   |
| `cd fe && bun run preview`         | Previews production build locally                    |
| `cd fe && bun run generate-routes` | Generates `routeTree.gen.ts` via TanStack Router CLI |
| `cd fe && bun run lint`            | Lints project files with ESLint                      |
| `cd fe && bun run format`          | Runs Prettier with `--write` and ESLint with `--fix` |
| `cd fe && bun run check`           | Checks formatting compliance with Prettier           |

### Backend Scripts (`be/`)

| Command                           | Purpose                                                |
| :-------------------------------- | :----------------------------------------------------- |
| `cd be && bun run dev`            | Starts Hono dev server with hot reload at `:3000`      |
| `cd be && bun test`               | Runs the backend test suite using Bun's native runner  |
| `cd be && bun test --watch`       | Runs backend tests in watch mode with hot reload       |
| `cd be && bunx drizzle-kit push`  | Pushes Drizzle schema changes directly to PostgreSQL   |
| `cd be && bun run src/db/seed.ts` | Runs the database seed script to populate sample data  |
| `cd be && bunx tsc --noEmit`      | Checks TypeScript type correctness across backend code |

---

## 5. Architectural & Coding Conventions

### A. TypeScript & Module Imports

- **Explicit Extensions Required**: `tsconfig.json` has `allowImportingTsExtensions: true` and `verbatimModuleSyntax: true`.
  - Always include explicit extensions for local imports (e.g., `import { BookTable } from "#/components/book-table.tsx";`).
  - Types must be imported using `import type { ... }` syntax.
- **Path Aliases**:
  - `#/*` points to `./src/*` inside `fe/`.
  - `@/*` points to `./src/*` inside `fe/` (primarily used for shadcn UI components).
  - `#backend/*` points to `../be/src/*` (used in `fe/src/lib/backend.ts` for type-only imports).

### B. React Query & State Transitions

- **Use `queryOptions`**: Export reusable query options functions in `fe/src/lib/query.ts` using `queryOptions({ ... })`.
- **Preserve Previous Data**: For paginated or filtered views, always set `placeholderData: keepPreviousData`. This keeps current results rendered while new parameters fetch in the background.
- **Prevent Focus Loss & Full-Page Flashing**:
  - **Never** replace the full component tree when `isLoading` changes during a filter or pagination change.
  - Only show skeleton/loading states on initial load (`isPending && !data`). Use Shadcn UI `<Skeleton>` instead of plain text placeholders.
  - For background updates, apply subtle non-blocking indicators (e.g., `opacity-60 transition-opacity` on the table container).
- **Fast Keystroke Handling**:
  - Always decouple immediate input feedback from query triggering.
  - Use React 19's `useDeferredValue` for search inputs to prevent spamming queries without losing local input responsiveness.

### C. Tables, Pagination & Filtering

- **TanStack Table Manual Modes**:
  - Tables connected to queries should use `manualFiltering: true`, `manualSorting: true`, and `manualPagination: true`.
- **Single Unified Filter Interface**:
  - Keep query filtering cohesive by passing a unified filter interface (e.g., `BookFilter`) accommodating basic reads, simple text search, and advanced criteria.
- **Array Mutation Safety**:
  - When sorting or mutating mock collections in `data.ts`, **always clone first** (`let result = [...mockBooks]`) to prevent in-place mutation of in-memory data structures.
- **0-Indexed Pagination**:
  - Pagination slicing calculation: `start = pageIndex * pageSize`, `end = start + pageSize`. Do not add arbitrary offsets.
  - Always reset `pageIndex` to `0` whenever a new search filter or sorting state is applied.

### D. UI & Styling

- Built using **Tailwind CSS v4** `@theme` configuration with CSS variables.
- Component library follows **Shadcn UI** conventions backed by `@base-ui/react` primitives.
- Maximize the use of installed Shadcn UI components (`Card`, `Badge`, `Input`, `Skeleton`, `Select`, `Button`, etc.) rather than manually constructing complex CSS or raw utility `<span>`/`<div>` elements.
- All interactive actions (e.g., borrow buttons, row clicks, links) must respect event propagation boundaries (`e.stopPropagation()`) when placed inside clickable table rows.
- Destructive or state-changing patron actions (e.g., borrowing confirmation, request cancellation, loan renewal) should use official Shadcn UI `<AlertDialog>` primitives to avoid accidental state mutations.

### E. Backend & API Conventions

- **Hono Route Chaining & RPC Typing**:
  - In `be/src/index.ts`, all route modules must be chained using `.route("/prefix", subRoute)` and exported as `export type AppType = typeof routes;`.
  - The frontend imports this type via `import type { AppType } from "#backend/index.ts"` to instantiate `hc<AppType>(...)`.
- **Authentication Guards & User Context**:
  - Protect authenticated member endpoints with `authGuard()`. It extracts the authenticated session from the Auth.js cookie token, verifies user status with the database, and attaches `c.set("currentUser", user)`. Unauthenticated calls throw `401 Unauthorized`.
  - Protect administrative endpoints with `adminGuard()`. Verifies `c.get("currentUser").role === 1`, throwing `403 Forbidden` if the user is a standard patron.
- **Custom Error Hierarchy**:
  - Centralize API errors using `be/src/exceptions/base.ts`: `BaseError`, `InvalidRequestError` (400), `ForbiddenError` (403), `NotFoundError` (404), `ConflictError` (409). Hono's `app.onError` formats these into uniform `{ error: { name, message } }` (or `{ error: { name, message, traces } }`) responses.
- **Validation Middleware Selection**:
  - Use `validateQueryRequest(schema)` for bodyless `GET` endpoints so callers only need to provide query params.
  - Use `validateJsonRequest(schema)` for endpoints accepting JSON bodies (`POST`, `PUT`, `PATCH`).
  - Use `validateParamRequest(schema)` for endpoints parameterizing path IDs (e.g. `/:borrowingId/cancel`, `/:borrowingId/renew`).
  - Use `validateFormRequest(schema)` for multipart/form-data endpoints.
- **Cross-Package Type Compatibility**:
  - Because `fe/` enforces `verbatimModuleSyntax`, all backend types re-exported or shared must use explicit `import type` and `export type` syntax in backend files.
- **Drizzle Query Safety**:
  - Always use parameterized Drizzle helpers (`ilike`, `eq`, `gte`, `lte`, `gt`, `and`, `or`, `asc`, `desc`, `count`) rather than raw SQL interpolation.

### F. Route Navigation Convention

- **Explicit Route Import & `.to` Property**:
  - Whenever specifying a navigation destination in any form—whether inside TanStack Router primitives (`<Link to={...}>`, `navigate({ to: ... })`) or non-TanStack consumers (such as Auth.js `signOut({ callbackUrl: ... })` or `signIn(..., { callbackUrl: ... })`):
  - **Always import `Route` from the target route file and alias it with a human-understandable name**:
    ```ts
    import { Route as homeRoute } from "#/routes/index.tsx";
    import { Route as loginRoute } from "#/routes/login.tsx";
    import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
    import { Route as adminBookDetailRoute } from "#/routes/_auth/dashboard/admin/books/$bookId.tsx";
    ```
  - **Always pass `routeAlias.to` instead of hardcoding route path strings**:
    ```tsx
    // Links
    <Link to={loginRoute.to}>Login</Link>
    <Link to={dashboardRoute.to}>Dashboard</Link>
    <Link to={adminBookDetailRoute.to} params={{ bookId: book.id }}>Manage</Link>

    // Programmatic navigation
    navigate({ to: dashboardRoute.to });

    // Non-TanStack consumers (e.g. Auth.js)
    signOut({ callbackUrl: loginRoute.to });
    signIn("google", { callbackUrl: dashboardRoute.to });
    ```
  - **Never use hardcoded strings** like `to="/login"`, `to="/"`, `to="/dashboard"`, or `to="/dashboard/admin/books"` directly.

### G. Backend Testing Conventions (`be/`)

- **Test Framework**: Use Bun's native test runner via `bun:test` (`import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from "bun:test"`). Do not install external test libraries (Jest, Vitest, Mocha).
- **Test File Location**: Place test suites in `be/tests/` (e.g., `be/tests/services/borrowings.test.ts`, `be/tests/services/books.test.ts`).
- **Focus on Business Invariants & Edge Cases**:
  - **Inventory Integrity**:
    - `availableCopies` must never exceed `totalCopies` or drop below `0`.
    - Returning (`status: 3`) or rejecting (`status: 5`) a borrowing must increment `availableCopies` by exactly 1.
    - Transitions that do not return inventory (e.g. `Requested -> ReadyToPickUp -> Borrowed`) must never replenish `availableCopies`.
    - Idempotency guard: attempting to return or reject an already returned or rejected borrowing must fail or prevent double-incrementing inventory.
  - **Single Active Loan Invariant**:
    - A user cannot request or borrow a book if they already have an active record (`Requested: 0`, `ReadyToPickUp: 1`, `Borrowed: 2`, `Overdue: 4`) for that same book.
  - **Patron Request Cancellation (`Requested: 0 -> Rejected: 5`)**:
    - Patrons can cancel their own pending requests.
    - Cancellation sets `status = 5 (Rejected)` and atomically restores inventory (`availableCopies = LEAST(totalCopies, availableCopies + 1)`).
    - Non-requested states cannot be cancelled (`ConflictError`).
  - **Loan Extension / 1-Click Renewal**:
    - Active loans (`Borrowed: 2`) can be extended by **+7 days** from the existing `dueDate`.
    - **Renewal Cap**: Patrons are limited to **1 renewal per loan** (`renewalCount < 1`) to prevent indefinite book hoarding; admins have override permissions.
    - **Overdue Guard**: Overdue loans (`status = 4` or `dueDate < now`) cannot be self-renewed.
    - **Inventory Neutral**: Renewals never modify `availableCopies` since the physical book is already checked out.
  - **Patron Borrowing Constraints**:
    - Maximum 5 active loans per patron (`MAX_ACTIVE_LOANS_PER_USER = 5`).
    - Patrons with any overdue book cannot request or borrow new books until overdue items are returned.
  - **Date Calculations**:
    - Transitions to `Borrowed (2)` must set `borrowedDate` to current timestamp and `dueDate` to `borrowedDate + 7 days`.
    - Transitions to `Returned (3)` must set `returnedDate` to current timestamp.
    - Overdue detection must identify records where `status = Borrowed (2)` and `dueDate < now`.
  - **Data Isolation & Cleanup**:
    - Tests modifying the database should clean up created test records in `afterEach` or `afterAll`, or use unique identifiers for test entities.

