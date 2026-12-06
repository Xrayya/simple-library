# Development & Contribution Guide

This guide covers setting up **Simple Library** locally, database migrations, running the 91-test verification suite, and our core engineering conventions.

---

## 1. Prerequisites

- **Runtime & Package Manager**: [Bun](https://bun.sh) v1.2+
- **Database**: PostgreSQL 15+ (local instance or managed service)
- **Node.js**: (Optional, Bun natively runs tests, builds, and scripts)

---

## 2. Environment Setup

Copy the environment templates in both `be/` and `fe/`:

### Backend Environment (`be/.env`)
```bash
cp be/.env.example be/.env
```
Key variables:
- `PORT=3000`
- `DATABASE_URL=postgresql://user:password@localhost:5432/simple_library`
- `AUTH_SECRET=your-random-32-character-secret`
- `AUTH_URL=http://localhost:3000`
- `FRONTEND_URL=http://localhost:3001`
- `GOOGLE_CLIENT_ID=optional-for-oauth`
- `GOOGLE_CLIENT_SECRET=optional-for-oauth`

### Frontend Environment (`fe/.env`)
```bash
cp fe/.env.example fe/.env
```
Key variables:
- `VITE_BACKEND_URL=http://localhost:3000`

---

## 3. Database Migration & Seeding

1. **Push Schema Changes to PostgreSQL**:
   ```bash
   cd be
   bunx drizzle-kit push
   ```
2. **Seed Sample Data**:
   Populates sample books across diverse categories, demo patrons, and an admin account (`admin@library.local`):
   ```bash
   cd be
   bun run src/db/seed.ts
   ```

---

## 4. Running the Application Locally

Start both servers in separate terminal sessions:

```bash
# Terminal 1: Backend Hono Server (http://localhost:3000)
cd be
bun run dev

# Terminal 2: Frontend Vite Server (http://localhost:3001)
cd fe
bun run dev
```

Visit `http://localhost:3001` to explore the public landing page, browse the catalog, or sign in to the management dashboard.

---

## 5. Testing & Quality Assurance

Simple Library uses Bun's native test runner (`bun:test`) with zero external test framework dependencies.

### Running Backend Tests
```bash
cd be
bun test
```
*Runs 91 tests across 6 suites covering route controllers, service layer transactions, adversarial QA, inventory drift prevention, and overdue calculations.*

### Running Type Checks
```bash
cd be
bunx tsc --noEmit
```

### Running Frontend Formatting, Linting & Build
```bash
cd fe
bun run format    # Runs Prettier and ESLint with auto-fix
bun run lint      # ESLint code check
bun run build     # Production bundle build with Vite & Rolldown
```

---

## 6. Engineering Conventions & Philosophy

These practical conventions keep our codebase maintainable, resilient, and enjoyable to work on:

### A. Simplicity & Direct Solutions First
- Implement the most direct solution for the task at hand.
- Avoid speculative architectures or premature abstractions.
- Keep the blast radius of changes small and verifiable.

### B. Type-Safe Route Navigation
- Never hardcode URL strings like `to="/dashboard"` or `to="/login"`.
- Always import the typed `Route` from the target file and reference its `.to` property:
  ```tsx
  import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
  
  // Link
  <Link to={dashboardRoute.to}>Dashboard</Link>
  
  // Programmatic
  navigate({ to: dashboardRoute.to });
  ```
  This guarantees that moving or renaming routes produces compile-time TypeScript errors instead of silent broken links.

### C. Code Hygiene & Blueprint Tagging
- We differentiate immediately active production code from speculative blueprints or educational reference templates.
- Any preserved pattern, sandbox logic, or fallback that is not actively wired into the live runtime flow must be clearly annotated:
  ```ts
  // INFO: [Just in case / Blueprint]
  ```
  This signals to contributors that the logic is an intentional reference rather than forgotten dead code.

### D. UI Resilience & Background Queries
- **Never unmount interactive controls**: Interactive inputs (such as search boxes) must never be replaced by full-page loading spinners during background parameter changes.
- **Fast Input Feedback**: Decouple immediate keystroke state from network requests using React 19's `useDeferredValue`.
- **Seamless Pagination**: Maintain existing rows during queries via React Query's `placeholderData: keepPreviousData`.

### E. Shadcn UI Primitives over Custom Utility Strings
- Prefer official Shadcn UI primitives (`Card`, `Badge`, `Input`, `Skeleton`, `Select`, `Button`, `<AlertDialog>`) rather than hand-rolling raw HTML elements with long manual utility strings.
- All destructive or binding patron actions (such as request cancellation or loan renewal) should use `<AlertDialog>` confirmation modals.

### F. Dual-Stack Verification Mandate
Before shipping or committing changes, verify both halves of the monorepo:
1. `cd fe && bun run format && bun run lint && bun run build`
2. `cd be && bun test && bunx tsc --noEmit`
