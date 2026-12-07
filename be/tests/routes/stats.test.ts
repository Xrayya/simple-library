import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import app from "../../src/index";
import {
  cleanupTestData,
  createTestAuthCookie,
  createTestBook,
  createTestUser,
} from "../test-utils";
import { db } from "../../src/db/db";
import { borrowings } from "../../src/db/schema";

describe("Stats Routes Integration", () => {
  let testUser: Awaited<ReturnType<typeof createTestUser>>;
  let adminCookie: string;
  let userCookie: string;
  const createdBookIds: string[] = [];
  const createdUserIds: string[] = [];
  const createdBorrowingIds: string[] = [];

  beforeEach(async () => {
    testUser = await createTestUser();
    createdUserIds.push(testUser.id);
    adminCookie = await createTestAuthCookie({ role: 1 });
    userCookie = await createTestAuthCookie({ role: 0, userId: testUser.id });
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

  describe("GET /stats/patron", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request("/api/stats/patron");
      expect(res.status).toBe(401);
    });

    it("should return empty stats for patron with no borrowings", async () => {
      const res = await app.request("/api/stats/patron", {
        headers: { cookie: userCookie },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.activeLoansCount).toBe(0);
      expect(data.maxActiveLoans).toBe(5);
      expect(data.lifetimeLoansCount).toBe(0);
      expect(data.onTimeRate).toBe(100);
      expect(data.isOverdue).toBe(false);
      expect(data.favoriteCategory).toBeNull();
    });

    it("should return correct patron stats with active and returned borrowings", async () => {
      const book1 = await createTestBook({ categoryName: "Science" });
      const book2 = await createTestBook({ categoryName: "Science" });
      createdBookIds.push(book1.id, book2.id);

      // 1 active borrowing
      const [borrowing1] = await db
        .insert(borrowings)
        .values({
          userId: testUser.id,
          bookId: book1.id,
          status: 2, // Borrowed
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        })
        .returning();
      createdBorrowingIds.push(borrowing1.id);

      // 1 returned borrowing
      const [borrowing2] = await db
        .insert(borrowings)
        .values({
          userId: testUser.id,
          bookId: book2.id,
          status: 3, // Returned
          dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          returnedDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // returned on time
        })
        .returning();
      createdBorrowingIds.push(borrowing2.id);

      const res = await app.request("/api/stats/patron", {
        headers: { cookie: userCookie },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.activeLoansCount).toBe(1);
      expect(data.lifetimeLoansCount).toBe(2);
      expect(data.returnedCount).toBe(1);
      expect(data.returnedOnTimeCount).toBe(1);
      expect(data.onTimeRate).toBe(100);
      expect(data.favoriteCategory).toBe("Science");
      expect(data.categoryBreakdown.length).toBe(1);
      expect(data.earliestDueBookTitle).toBe(book1.title);
      expect(data.isOverdue).toBe(false);
    });
  });

  describe("GET /stats/admin", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request("/api/stats/admin");
      expect(res.status).toBe(401);
    });

    it("should reject non-admin patron with 403", async () => {
      const res = await app.request("/api/stats/admin", {
        headers: { cookie: userCookie },
      });
      expect(res.status).toBe(403);
    });

    it("should return comprehensive admin stats for librarian", async () => {
      const book = await createTestBook({
        totalCopies: 5,
        availableCopies: 3,
        categoryName: "Fiction",
      });
      createdBookIds.push(book.id);

      const res = await app.request("/api/stats/admin", {
        headers: { cookie: adminCookie },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as any;

      expect(typeof data.totalBooks).toBe("number");
      expect(typeof data.totalCopies).toBe("number");
      expect(typeof data.availableCopies).toBe("number");
      expect(typeof data.inventoryUtilizationRate).toBe("number");
      expect(data.statusCounts).toBeDefined();
      expect(typeof data.statusCounts.requested).toBe("number");
      expect(typeof data.statusCounts.borrowed).toBe("number");
      expect(Array.isArray(data.topBorrowedBooks)).toBe(true);
      expect(Array.isArray(data.categoryBreakdown)).toBe(true);
      expect(typeof data.totalPatrons).toBe("number");
    });
  });
});
