import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  borrowBook,
  getUserActiveBorrowings,
  getUserBorrowedBooks,
  getAdminBorrowings,
  updateBorrowingStatus,
} from "../../src/services/borrowings";
import { getBookById } from "../../src/services/books";
import { ConflictError, NotFoundError } from "../../src/exceptions/base";
import { cleanupTestData, createTestBook, createTestUser } from "../test-utils";
import { db } from "../../src/db/db";
import { borrowings } from "../../src/db/schema";
import { eq } from "drizzle-orm";

describe("Borrowings Service", () => {
  let testUser: Awaited<ReturnType<typeof createTestUser>>;
  const createdBookIds: string[] = [];
  const createdUserIds: string[] = [];
  const createdBorrowingIds: string[] = [];

  beforeEach(async () => {
    testUser = await createTestUser();
    createdUserIds.push(testUser.id);
  });

  afterEach(async () => {
    await cleanupTestData({
      borrowingIds: [...createdBorrowingIds],
      bookIds: [...createdBookIds],
      userIds: [...createdUserIds],
    });
    createdBorrowingIds.length = 0;
    createdBookIds.length = 0;
    createdUserIds.length = 0;
  });

  describe("borrowBook - Happy Path & Decrement", () => {
    it("should decrement availableCopies and create a borrowing with status 0 (Requested)", async () => {
      const book = await createTestBook({ totalCopies: 3, availableCopies: 3 });
      createdBookIds.push(book.id);

      const borrowing = await borrowBook({
        userId: testUser.id,
        bookId: book.id,
      });
      createdBorrowingIds.push(borrowing.id);

      expect(borrowing.id).toBeDefined();
      expect(borrowing.status).toBe(0); // Requested
      expect(borrowing.userId).toBe(testUser.id);
      expect(borrowing.bookId).toBe(book.id);

      // Verify book inventory decremented
      const updatedBook = await getBookById(book.id);
      expect(updatedBook.availableCopies).toBe(2);
      expect(updatedBook.totalCopies).toBe(3);
    });
  });

  describe("borrowBook - Boundary & Invariant Constraints", () => {
    it("should reject borrowing when book has 0 available copies", async () => {
      const book = await createTestBook({ totalCopies: 1, availableCopies: 0 });
      createdBookIds.push(book.id);

      await expect(
        borrowBook({ userId: testUser.id, bookId: book.id }),
      ).rejects.toThrow(ConflictError);

      const checkBook = await getBookById(book.id);
      expect(checkBook.availableCopies).toBe(0);
    });

    it("should throw NotFoundError for non-existent bookId", async () => {
      const nonExistentId = crypto.randomUUID();
      await expect(
        borrowBook({ userId: testUser.id, bookId: nonExistentId }),
      ).rejects.toThrow(NotFoundError);
    });

    it("should enforce Single Active Loan Invariant (cannot borrow same book twice while active)", async () => {
      const book = await createTestBook({ totalCopies: 5, availableCopies: 5 });
      createdBookIds.push(book.id);

      const firstBorrowing = await borrowBook({
        userId: testUser.id,
        bookId: book.id,
      });
      createdBorrowingIds.push(firstBorrowing.id);

      // Attempting to borrow the same book again while in Requested (0)
      await expect(
        borrowBook({ userId: testUser.id, bookId: book.id }),
      ).rejects.toThrow(ConflictError);

      // Move first borrowing to ReadyToPickUp (1)
      await updateBorrowingStatus(firstBorrowing.id, 1);
      await expect(
        borrowBook({ userId: testUser.id, bookId: book.id }),
      ).rejects.toThrow(ConflictError);

      // Move first borrowing to Borrowed (2)
      await updateBorrowingStatus(firstBorrowing.id, 2);
      await expect(
        borrowBook({ userId: testUser.id, bookId: book.id }),
      ).rejects.toThrow(ConflictError);
    });

    it("should allow borrowing again after previous borrowing was Returned (3) or Rejected (5)", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      // First borrowing -> Returned
      const b1 = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(b1.id);
      await updateBorrowingStatus(b1.id, 2); // Borrowed
      await updateBorrowingStatus(b1.id, 3); // Returned

      // Now user should be permitted to borrow again
      const b2 = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(b2.id);
      expect(b2.id).toBeDefined();

      // Reject b2 -> user can borrow b3
      await updateBorrowingStatus(b2.id, 5); // Rejected
      const b3 = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(b3.id);
      expect(b3.id).toBeDefined();
    });

    it("should prevent patron with overdue books from borrowing new books", async () => {
      const book1 = await createTestBook();
      const book2 = await createTestBook();
      createdBookIds.push(book1.id, book2.id);

      const b1 = await borrowBook({ userId: testUser.id, bookId: book1.id });
      createdBorrowingIds.push(b1.id);

      // Transition to borrowed and simulate past due
      await updateBorrowingStatus(b1.id, 2);
      await db
        .update(borrowings)
        .set({
          dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        })
        .where(eq(borrowings.id, b1.id));

      // Attempting to borrow another book must be rejected
      await expect(
        borrowBook({ userId: testUser.id, bookId: book2.id }),
      ).rejects.toThrow(ConflictError);
    });

    it("should prevent patron from exceeding MAX_ACTIVE_LOANS_PER_USER (5 books)", async () => {
      for (let i = 0; i < 5; i++) {
        const book = await createTestBook();
        createdBookIds.push(book.id);
        const b = await borrowBook({ userId: testUser.id, bookId: book.id });
        createdBorrowingIds.push(b.id);
      }

      // Attempting 6th active loan must fail
      const extraBook = await createTestBook();
      createdBookIds.push(extraBook.id);

      await expect(
        borrowBook({ userId: testUser.id, bookId: extraBook.id }),
      ).rejects.toThrow(ConflictError);
    });

    it("adversarial: concurrent double-borrow for same book by same user must be rejected", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const results = await Promise.allSettled([
        borrowBook({ userId: testUser.id, bookId: book.id }),
        borrowBook({ userId: testUser.id, bookId: book.id }),
      ]);

      const fulfilled = results.filter((r) => r.status === "fulfilled");
      const rejected = results.filter((r) => r.status === "rejected");

      for (const f of fulfilled) {
        if (f.status === "fulfilled") {
          createdBorrowingIds.push(f.value.id);
        }
      }

      // Exactly 1 must succeed, and 1 must fail due to single active loan invariant
      expect(fulfilled.length).toBe(1);
      expect(rejected.length).toBe(1);

      // Book inventory should only be decremented by 1
      const checkBook = await getBookById(book.id);
      expect(checkBook.availableCopies).toBe(1);
    });
  });

  describe("updateBorrowingStatus - Transitions & Date Calculations", () => {
    it("should calculate borrowedDate and dueDate (+7 days) when transitioning to Borrowed (2)", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const borrowing = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(borrowing.id);

      const before = Date.now();
      const updated = await updateBorrowingStatus(borrowing.id, 2);
      const after = Date.now();

      expect(updated.status).toBe(2);
      expect(updated.borrowedDate).toBeDefined();
      expect(updated.dueDate).toBeDefined();

      // Verify 7-day offset in database
      const [record] = await db
        .select()
        .from(borrowings)
        .where(eq(borrowings.id, borrowing.id));

      expect(record.borrowedDate).toBeDefined();
      expect(record.dueDate).toBeDefined();

      const borrowedTime = record.borrowedDate!.getTime();
      const dueTime = record.dueDate!.getTime();
      const diffDays = (dueTime - borrowedTime) / (1000 * 60 * 60 * 24);

      expect(borrowedTime).toBeGreaterThanOrEqual(before - 1000);
      expect(borrowedTime).toBeLessThanOrEqual(after + 1000);
      expect(Math.round(diffDays)).toBe(7);
    });

    it("should set returnedDate and restore availableCopies on transition to Returned (3)", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const b = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(b.id);

      const bookMid = await getBookById(book.id);
      expect(bookMid.availableCopies).toBe(1);

      await updateBorrowingStatus(b.id, 2); // Borrowed
      const updated = await updateBorrowingStatus(b.id, 3); // Returned

      expect(updated.status).toBe(3);
      expect(updated.returnedDate).toBeDefined();

      const bookFinal = await getBookById(book.id);
      expect(bookFinal.availableCopies).toBe(2);
    });

    it("should restore availableCopies on transition to Rejected (5)", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const b = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(b.id);

      expect((await getBookById(book.id)).availableCopies).toBe(1);

      const updated = await updateBorrowingStatus(b.id, 5); // Rejected
      expect(updated.status).toBe(5);

      expect((await getBookById(book.id)).availableCopies).toBe(2);
    });

    it("should throw NotFoundError for non-existent borrowingId", async () => {
      const nonExistent = crypto.randomUUID();
      await expect(updateBorrowingStatus(nonExistent, 1)).rejects.toThrow(NotFoundError);
    });
  });

  describe("Adversarial QA: Inventory Drift & Idempotency", () => {
    it("adversarial: double return must NOT increment availableCopies twice", async () => {
      // Setup: 2 total copies. User 1 borrows copy 1. User 2 borrows copy 2.
      // Available copies = 0.
      const user2 = await createTestUser();
      createdUserIds.push(user2.id);

      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const b1 = await borrowBook({ userId: testUser.id, bookId: book.id });
      const b2 = await borrowBook({ userId: user2.id, bookId: book.id });
      createdBorrowingIds.push(b1.id, b2.id);

      expect((await getBookById(book.id)).availableCopies).toBe(0);

      // Transition b1 to Borrowed then Returned: availableCopies becomes 1. b2 is STILL active.
      await updateBorrowingStatus(b1.id, 2);
      await updateBorrowingStatus(b1.id, 3);
      expect((await getBookById(book.id)).availableCopies).toBe(1);

      // Adversarial attack: Admin (or rogue caller) calls updateBorrowingStatus to Returned (3) again on b1!
      // Since totalCopies (2) > availableCopies (1), a naive implementation checks `availableCopies < totalCopies`
      // and will erroneously increment availableCopies to 2 even though b2 is still unreturned!
      try {
        await updateBorrowingStatus(b1.id, 3);
      } catch {
        // If it throws an error on duplicate return, that is also valid protection
      }

      // Invariant: availableCopies must still be 1, NOT 2!
      const bookAfterSecondReturn = await getBookById(book.id);
      expect(bookAfterSecondReturn.availableCopies).toBe(1);
    });

    it("adversarial: rejecting an already returned borrowing must NOT increment availableCopies", async () => {
      const user2 = await createTestUser();
      createdUserIds.push(user2.id);

      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const b1 = await borrowBook({ userId: testUser.id, bookId: book.id });
      const b2 = await borrowBook({ userId: user2.id, bookId: book.id });
      createdBorrowingIds.push(b1.id, b2.id);

      // Transition b1 to Borrowed then Returned
      await updateBorrowingStatus(b1.id, 2);
      await updateBorrowingStatus(b1.id, 3);
      expect((await getBookById(book.id)).availableCopies).toBe(1);

      // Adversarial: attempt to reject b1 after it was already returned
      try {
        await updateBorrowingStatus(b1.id, 5);
      } catch {
        // Thrown error is valid
      }

      // Invariant: availableCopies must NOT increase beyond 1
      const checkBook = await getBookById(book.id);
      expect(checkBook.availableCopies).toBe(1);
    });

    it("adversarial: transitions from non-active states must not create inventory out of thin air", async () => {
      const book = await createTestBook({ totalCopies: 1, availableCopies: 1 });
      createdBookIds.push(book.id);

      const b = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(b.id);
      expect((await getBookById(book.id)).availableCopies).toBe(0);

      // Reject b: availableCopies becomes 1
      await updateBorrowingStatus(b.id, 5);
      expect((await getBookById(book.id)).availableCopies).toBe(1);

      // Now call reject again
      try {
        await updateBorrowingStatus(b.id, 5);
      } catch {
        // Thrown error is acceptable
      }

      const check = await getBookById(book.id);
      expect(check.availableCopies).toBe(1);
      expect(check.availableCopies).toBeLessThanOrEqual(check.totalCopies);
    });

    it("adversarial: concurrent borrow attempts must never cause negative availableCopies (overselling)", async () => {
      // 1 copy available, 2 users trying to borrow simultaneously
      const user2 = await createTestUser();
      createdUserIds.push(user2.id);

      const book = await createTestBook({ totalCopies: 1, availableCopies: 1 });
      createdBookIds.push(book.id);

      const results = await Promise.allSettled([
        borrowBook({ userId: testUser.id, bookId: book.id }),
        borrowBook({ userId: user2.id, bookId: book.id }),
      ]);

      const fulfilled = results.filter((r) => r.status === "fulfilled");
      const rejected = results.filter((r) => r.status === "rejected");

      for (const f of fulfilled) {
        if (f.status === "fulfilled") {
          createdBorrowingIds.push(f.value.id);
        }
      }

      // Exactly 1 must succeed, 1 must fail
      expect(fulfilled.length).toBe(1);
      expect(rejected.length).toBe(1);

      const checkBook = await getBookById(book.id);
      expect(checkBook.availableCopies).toBe(0);
    });

    it("adversarial: illegal state transitions must be rejected with ConflictError", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const b = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(b.id);

      // 1. Cannot jump directly from Requested (0) to Returned (3) without ever being Borrowed
      await expect(updateBorrowingStatus(b.id, 3)).rejects.toThrow(ConflictError);

      // Transition properly: Requested (0) -> ReadyToPickUp (1) -> Borrowed (2) -> Returned (3)
      await updateBorrowingStatus(b.id, 1);
      await updateBorrowingStatus(b.id, 2);
      await updateBorrowingStatus(b.id, 3);

      // 2. Cannot transition backwards from terminal Returned (3) to Borrowed (2)
      await expect(updateBorrowingStatus(b.id, 2)).rejects.toThrow(ConflictError);

      // 3. Cannot transition backwards from terminal Returned (3) to ReadyToPickUp (1)
      await expect(updateBorrowingStatus(b.id, 1)).rejects.toThrow(ConflictError);
    });
  });

  describe("Automatic Overdue Calculations", () => {
    it("should automatically mark borrowed books as Overdue (4) if past dueDate", async () => {
      const book = await createTestBook();
      createdBookIds.push(book.id);

      const b = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(b.id);

      // Manually simulate a past due loan in DB
      const pastDueDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000); // 2 days ago
      await db
        .update(borrowings)
        .set({
          status: 2, // Borrowed
          borrowedDate: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
          dueDate: pastDueDate,
        })
        .where(eq(borrowings.id, b.id));

      // Trigger getUserActiveBorrowings (which runs updateOverdueBorrowings)
      const active = await getUserActiveBorrowings(testUser.id);
      const target = active.find((r) => r.id === b.id);

      expect(target).toBeDefined();
      expect(target!.status).toBe(4); // Overdue!

      // Verify admin borrowings also sees it as overdue
      const adminList = await getAdminBorrowings({ userId: testUser.id });
      const adminTarget = adminList.borrowings.find((r) => r.id === b.id);
      expect(adminTarget?.status).toBe(4);
    });

    it("should successfully return an Overdue (4) book and restore availableCopies", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const b = await borrowBook({ userId: testUser.id, bookId: book.id });
      createdBorrowingIds.push(b.id);

      // Mark as overdue
      await db
        .update(borrowings)
        .set({
          status: 4, // Overdue
          borrowedDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          dueDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        })
        .where(eq(borrowings.id, b.id));

      expect((await getBookById(book.id)).availableCopies).toBe(1);

      // Return overdue book
      const res = await updateBorrowingStatus(b.id, 3);
      expect(res.status).toBe(3);

      // Inventory restored
      expect((await getBookById(book.id)).availableCopies).toBe(2);
    });
  });
});
