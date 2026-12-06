import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import app from "../../src/index";
import {
  cleanupTestData,
  createTestAuthCookie,
  createTestBook,
  createTestUser,
} from "../test-utils";

describe("Borrowings Routes Integration", () => {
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

  describe("POST /borrowings", () => {
    it("should create borrowing and return 201 Created", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const res = await app.request("/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });

      expect(res.status).toBe(201);
      const data = (await res.json()) as any;
      expect(data.id).toBeDefined();
      expect(data.status).toBe(0);
      createdBorrowingIds.push(data.id);
    });

    it("should return 400 for malformed UUID in body", async () => {
      const res = await app.request("/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "not-a-uuid",
          bookId: "not-a-uuid",
        }),
      });

      expect(res.status).toBe(400);
    });

    it("should return 404 when book does not exist", async () => {
      const res = await app.request("/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: crypto.randomUUID(),
        }),
      });

      expect(res.status).toBe(404);
    });

    it("should return 409 Conflict when 0 copies available", async () => {
      const book = await createTestBook({ totalCopies: 1, availableCopies: 0 });
      createdBookIds.push(book.id);

      const res = await app.request("/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });

      expect(res.status).toBe(409);
    });

    it("should return 409 Conflict when user already has an active loan for the book", async () => {
      const book = await createTestBook({ totalCopies: 3, availableCopies: 3 });
      createdBookIds.push(book.id);

      // First request
      const firstRes = await app.request("/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      expect(firstRes.status).toBe(201);
      const firstData = (await firstRes.json()) as any;
      createdBorrowingIds.push(firstData.id);

      // Second request (duplicate)
      const secondRes = await app.request("/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      expect(secondRes.status).toBe(409);
    });
  });

  describe("GET /borrowings (Admin view)", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request("/borrowings");
      expect(res.status).toBe(401);
    });

    it("should reject non-admin request with 403 Forbidden", async () => {
      const res = await app.request("/borrowings", {
        headers: { cookie: userCookie },
      });
      expect(res.status).toBe(403);
    });

    it("should return 200 and borrowings list for admin", async () => {
      const res = await app.request("/borrowings", {
        headers: { cookie: adminCookie },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.borrowings).toBeDefined();
      expect(data.totalCount).toBeDefined();
    });
  });

  describe("PATCH /borrowings/:borrowingId/status", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request(`/borrowings/${crypto.randomUUID()}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: 1 }),
      });
      expect(res.status).toBe(401);
    });

    it("should reject non-admin request with 403 Forbidden", async () => {
      const res = await app.request(`/borrowings/${crypto.randomUUID()}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({ status: 1 }),
      });
      expect(res.status).toBe(403);
    });

    it("should update borrowing status and return 200 when admin", async () => {
      const book = await createTestBook();
      createdBookIds.push(book.id);

      const createRes = await app.request("/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      const patchRes = await app.request(`/borrowings/${borrowing.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: adminCookie,
        },
        body: JSON.stringify({ status: 2 }), // Borrowed
      });

      expect(patchRes.status).toBe(200);
      const data = (await patchRes.json()) as any;
      expect(data.status).toBe(2);
      expect(data.borrowedDate).toBeDefined();
      expect(data.dueDate).toBeDefined();
    });

    it("should return 400 for out-of-range status value", async () => {
      const res = await app.request(`/borrowings/${crypto.randomUUID()}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: adminCookie,
        },
        body: JSON.stringify({ status: 99 }),
      });

      expect(res.status).toBe(400);
    });

    it("should return 404 for non-existent borrowingId", async () => {
      const res = await app.request(`/borrowings/${crypto.randomUUID()}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: adminCookie,
        },
        body: JSON.stringify({ status: 1 }),
      });

      expect(res.status).toBe(404);
    });
  });

  describe("GET /borrowings/active/:userId and /borrowings/my/:userId", () => {
    it("should retrieve active loans for user", async () => {
      const book = await createTestBook();
      createdBookIds.push(book.id);

      const createRes = await app.request("/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      const activeRes = await app.request(`/borrowings/active/${testUser.id}`);
      expect(activeRes.status).toBe(200);
      const activeList = (await activeRes.json()) as any[];
      expect(activeList.some((b) => b.id === borrowing.id)).toBe(true);

      const myRes = await app.request(`/borrowings/my/${testUser.id}`);
      expect(myRes.status).toBe(200);
      const myData = (await myRes.json()) as any;
      expect(myData.books.some((b: any) => b.borrowingId === borrowing.id)).toBe(true);
    });
  });
});
