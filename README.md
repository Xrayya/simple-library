# Simple Library

> **A modern, end-to-end type-safe civic library and circulation management system.**  
> Built with **React 19**, **Vite 8**, **TanStack Router/Query/Table**, **Hono v4**, **Drizzle ORM**, and **PostgreSQL**.

---

## 📖 Overview

**Simple Library** is a full-stack web application designed to bridge community storytelling with high-integrity software engineering. It powers both a public civic library identity and a modern management portal, enabling patrons to discover books, request loans, and extend checkouts with one click, while providing librarians with a real-time circulation desk to manage inventory and monitor patron records.

---

## ⚡ Technical Highlights

- **Zero Code-Gen Type Safety**: Frontend API calls share backend route definitions through Hono's RPC client (`hc<AppType>`), eliminating the need for Swagger, OpenAPI code generators, or manual synchronization.
- **Atomic Inventory Integrity**: Eliminates race conditions, overselling, and phantom stock using parameterized atomic SQL math (`LEAST` and `GREATEST`) within database transactions.
- **Resilient UI State**: Uses React 19's `useDeferredValue` and React Query's `placeholderData: keepPreviousData` to ensure search inputs and interactive tables never flash or unmount during background queries.
- **Comprehensive Test Suite**: 91 native integration and service tests executed with Bun's built-in test runner, verifying domain invariants, concurrency guards, and edge cases.
- **Strict Role-Based Access Control**: Dual-tier permissions separating standard patrons from administrative staff via Auth.js session verification and backend route guards (`authGuard()`, `adminGuard()`).

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, TypeScript, Tailwind CSS v4, Base UI, Shadcn UI, Lucide Icons |
| **Routing & State** | TanStack Router (file-based), TanStack Query v5, TanStack Table v9, TanStack Form |
| **Backend** | Bun runtime, Hono v4 web framework, Auth.js (OAuth & credentials) |
| **Data & ORM** | PostgreSQL, Drizzle ORM, Drizzle Kit |
| **Validation** | Zod 4 request and query schema validation |
| **Testing** | Bun native test runner (`bun:test`) — 91 passing test cases |

---

## 🚀 Key Features

### For Patrons
- **Curated Open Catalog**: Browse hundreds of physical books across software engineering, literature, psychology, and science with real-time stock availability badges.
- **Fast Search & Filtering**: Substring title/author search with category filtering and instant responsiveness.
- **1-Click Borrowing**: Place loan reservations with a single click.
- **Self-Service Cancellation**: Cancel pending requests directly from the patron portal before checkout to release copies immediately.
- **1-Click Loan Renewal**: Extend active loans by **+7 days** with an automated due date preview and overdue lockout protections.
- **Due Date Tracking**: Clear status badges (`Requested`, `Ready for Pickup`, `Borrowed`, `Overdue`, `Returned`).

### For Librarians & Staff
- **Circulation Desk**: Process loans through their complete lifecycle (Approve &rarr; Check Out &rarr; Return &rarr; Reject).
- **Inventory Management**: Add, update, and manage book stock with safeguards preventing reduction below currently loaned copies.
- **Patron Directory**: View member profiles, active borrowing metrics, and circulation history.
- **Overdue Guard**: Automatic detection of past-due loans with system blocks on new borrowings until items are returned.

---

## 📚 Technical Documentation

Deep-dive documentation for architects, evaluators, and contributors:

- 🏛️ [**System Architecture**](docs/ARCHITECTURE.md) — Monorepo layout, module boundaries, RPC type safety, and authentication pipeline.
- 🔄 [**Data Flows & Invariants**](docs/DATA_FLOWS.md) — Borrowing lifecycle state machine, atomic SQL concurrency equations, and sequence diagrams.
- 📡 [**API Reference**](docs/API_REFERENCE.md) — Complete REST/RPC endpoint specifications, parameters, and error envelopes.
- 🛠️ [**Development & Conventions**](docs/DEVELOPMENT_GUIDE.md) — Local setup, database seeding, running the 91-test QA suite, and engineering conventions.

---

## 🏁 Quick Start

### 1. Prerequisites
- [Bun](https://bun.sh) (v1.2+)
- PostgreSQL 15+

### 2. Environment Configuration
```bash
# Backend setup
cp be/.env.example be/.env

# Frontend setup
cp fe/.env.example fe/.env
```

### 3. Database Migration & Seeding
```bash
cd be
bunx drizzle-kit push      # Push Drizzle schema to PostgreSQL
bun run src/db/seed.ts     # Populate demo books, patrons, and admin account
```

### 4. Start Development Servers
```bash
# Terminal 1: Backend Server (http://localhost:3000)
cd be && bun run dev

# Terminal 2: Frontend Client (http://localhost:3001)
cd fe && bun run dev
```

Visit [`http://localhost:3001`](http://localhost:3001) to explore the public landing page or access the dashboard.

---

## 🧪 Verification & Testing

Verify both halves of the monorepo:

```bash
# Backend test suite (91 tests) & typecheck
cd be && bun test && bunx tsc --noEmit

# Frontend linting, formatting & production build
cd fe && bun run format && bun run lint && bun run build
```

---

## 📄 License

This project is open-source software licensed under the [MIT License](LICENSE).
