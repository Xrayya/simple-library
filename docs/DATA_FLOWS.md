# Data Flows & Domain Invariants

This document outlines the borrowing lifecycle state machine, atomic inventory concurrency math, business invariants, and client-server data flows in **Simple Library**.

---

## 1. Borrowing Lifecycle State Machine

Each book loan record in the database transitions through a strictly governed state machine:

```mermaid
stateDiagram-v2
    [*] --> Requested: Patron borrows book (Copies - 1)
    
    Requested --> ReadyToPickUp: Admin approves request (Inventory untouched)
    Requested --> Rejected: Patron cancels OR Admin rejects (Copies + 1)
    
    ReadyToPickUp --> Borrowed: Admin checks out book (Sets borrowedDate, dueDate +7d)
    ReadyToPickUp --> Rejected: Admin cancels/rejects (Copies + 1)
    
    Borrowed --> Borrowed: 1-Click Renewal (Extends dueDate +7d, renewalCount + 1)
    Borrowed --> Returned: Book returned to desk (Copies + 1, sets returnedDate)
    Borrowed --> Overdue: dueDate < now (Disables renewals, blocks new loans)
    
    Overdue --> Returned: Book returned to desk (Copies + 1, sets returnedDate)
    
    Returned --> [*]
    Rejected --> [*]
```

### Status Reference Table

| Status | Code | Meaning | Inventory Impact | Eligible Next Actions |
| :--- | :---: | :--- | :---: | :--- |
| **Requested** | `0` | Patron requested checkout | Decremented by 1 at request | Admin approve (`1`), Admin reject (`5`), Patron cancel (`5`) |
| **ReadyToPickUp** | `1` | Book pulled from shelf | Neutral | Admin check out (`2`), Admin reject (`5`) |
| **Borrowed** | `2` | Active loan with patron | Neutral | Renew loan (+7d), Admin return (`3`), Auto overdue (`4`) |
| **Returned** | `3` | Physical book returned | Restored by 1 | Terminal state (read-only history) |
| **Overdue** | `4` | Active loan past due date | Neutral | Admin return (`3`) |
| **Rejected** | `5` | Request cancelled or declined | Restored by 1 | Terminal state (read-only history) |

---

## 2. Concurrency & Inventory Integrity Math

A critical requirement in library circulation is ensuring inventory counts never drift, oversell, or produce phantom stock due to race conditions or duplicate actions.

### Invariant Equations
1. **Capacity Boundary**:
   $$\forall \text{ book}: 0 \le \text{availableCopies} \le \text{totalCopies}$$
2. **Borrowed Consistency**:
   $$\text{loanedCopies} = \text{totalCopies} - \text{availableCopies}$$

### Atomic SQL Operations
All mutations use parameterized atomic SQL expressions inside database transactions:

- **Decrementing Inventory (Loan Request)**:
  ```sql
  UPDATE books
  SET "availableCopies" = GREATEST(0, "availableCopies" - 1),
      "updatedAt" = NOW()
  WHERE id = $bookId AND "availableCopies" > 0;
  ```
  If zero rows are updated, the transaction aborts with a `ConflictError("No available copies to borrow")`.

- **Restoring Inventory (Return / Rejection / Cancellation)**:
  ```sql
  UPDATE books
  SET "availableCopies" = LEAST("totalCopies", "availableCopies" + 1),
      "updatedAt" = NOW()
  WHERE id = $bookId;
  ```
  Using `LEAST("totalCopies", ...)` acts as a mathematical ceiling preventing inventory inflation.

### Idempotency & Transition Guards
- **Double-Return Guard**: Once a borrowing reaches `Returned (3)` or `Rejected (5)`, subsequent mutation attempts trigger a `ConflictError` or `400 Bad Request`, preventing double-incrementing inventory.
- **Single Active Loan Guard**: A patron cannot borrow or reserve a book if they already hold an active record (`status IN (0, 1, 2, 4)`) for that same book.

---

## 3. Patron Workflows & Sequence Diagrams

### A. Patron Borrow Request & Cancellation Flow

```mermaid
sequenceDiagram
    autonumber
    actor Patron
    participant UI as Patron UI
    participant Route as /borrowings
    participant Service as BorrowingsService
    participant DB as PostgreSQL

    Patron->>UI: Click "Borrow Book"
    UI->>Route: POST /borrowings { bookId }
    Route->>Service: borrowBook(bookId, patronId)
    
    rect rgb(240, 245, 255)
        Note over Service,DB: Database Transaction
        Service->>DB: Check active loans count < 5
        Service->>DB: Check for any overdue loans
        Service->>DB: Verify patron does not already hold this book
        Service->>DB: Atomic decrement availableCopies > 0
        Service->>DB: INSERT INTO borrowings (status: 0)
    end

    DB-->>Service: Borrowing created
    Service-->>Route: Return borrowing record
    Route-->>UI: 201 Created
    UI-->>Patron: Toast "Book requested successfully"

    opt Patron Self-Service Cancellation
        Patron->>UI: Click "Cancel Request"
        UI->>UI: Open Shadcn <AlertDialog> confirmation
        Patron->>UI: Confirm cancellation
        UI->>Route: POST /borrowings/:id/cancel
        Route->>Service: cancelBorrowingRequest(id, patronId)
        rect rgb(240, 245, 255)
            Note over Service,DB: Database Transaction
            Service->>DB: Verify borrowing is status 0 & belongs to patron
            Service->>DB: UPDATE borrowings SET status = 5
            Service->>DB: Atomic increment availableCopies (LEAST totalCopies)
        end
        DB-->>Service: Update committed
        Service-->>Route: Return cancelled record
        Route-->>UI: 200 OK
        UI-->>Patron: Toast "Request cancelled"
    end
```

---

### B. 1-Click Loan Renewal Flow

Active loans (`status: 2`) can be extended by +7 days directly from the member portal.

```mermaid
sequenceDiagram
    autonumber
    actor Patron
    participant UI as Patron UI
    participant Route as POST /borrowings/:id/renew
    participant Service as BorrowingsService
    participant DB as PostgreSQL

    Patron->>UI: Click "Renew (+7 Days)"
    UI->>UI: Display projected new due date in <AlertDialog>
    Patron->>UI: Confirm Renewal
    UI->>Route: POST /borrowings/:id/renew
    Route->>Service: renewBorrowing(id, patronId, isAdmin)

    Service->>DB: Fetch borrowing record
    
    alt Status !== 2 (Not Active Loan)
        Service-->>Route: throw ConflictError("Only active loans can be renewed")
    else Overdue (status === 4 OR dueDate < now)
        Service-->>Route: throw ConflictError("Overdue loans cannot be renewed")
    else Patron renewalCount >= 1 (Cap Reached)
        Service-->>Route: throw ConflictError("Renewal limit reached (max 1)")
    else Valid Renewal
        Service->>DB: UPDATE borrowings SET dueDate = dueDate + 7 days, renewalCount = renewalCount + 1
        DB-->>Service: Return updated borrowing
        Service-->>Route: 200 OK
        Route-->>UI: Return updated record
        UI-->>Patron: Toast "Loan renewed for +7 days"
    end
```

---

## 4. Search, Filter & Pagination Data Flow

To ensure the user interface remains responsive and never unmounts interactive inputs during background network queries, Simple Library uses React 19's `useDeferredValue` combined with React Query's `placeholderData: keepPreviousData`.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Input as Search Input
    participant Deferred as useDeferredValue
    participant Query as React Query (useQuery)
    participant Server as Backend API (/books)

    User->>Input: Types "Clean Code"
    Input-->>User: Immediate visual update in input field
    Input->>Deferred: Update deferred search string
    Note over Deferred: React prioritizes keystrokes, deferring query fetch
    Deferred->>Query: Parameter change { searchString: "Clean Code", pageIndex: 0 }
    
    Query->>Server: GET /books?searchString=Clean+Code&pageIndex=0&pageSize=10
    Note over Query: placeholderData: keepPreviousData retains existing table view
    Server-->>Query: Return fresh paginated result
    Query-->>Input: Update table rows with fresh results
```
