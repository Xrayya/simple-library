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
    it("should return 401 when unauthenticated", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const res = await app.request("/api/borrowings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });

      expect(res.status).toBe(401);
    });

    it("should create borrowing and return 201 Created", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const res = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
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

    it("should ignore impersonated userId and use currentUser.id for standard users", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);
      const otherUser = await createTestUser();
      createdUserIds.push(otherUser.id);

      const res = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: otherUser.id, // spoofed other user's ID
          bookId: book.id,
        }),
      });

      expect(res.status).toBe(201);
      const data = (await res.json()) as any;
      expect(data.userId).toBe(testUser.id); // Bound to currentUser.id!
      createdBorrowingIds.push(data.id);
    });

    it("should return 400 for malformed UUID in body", async () => {
      const res = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: "not-a-uuid",
          bookId: "not-a-uuid",
        }),
      });

      expect(res.status).toBe(400);
    });

    it("should return 404 when book does not exist", async () => {
      const res = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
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

      const res = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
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
      const firstRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      expect(firstRes.status).toBe(201);
      const firstData = (await firstRes.json()) as any;
      createdBorrowingIds.push(firstData.id);

      // Second request (duplicate)
      const secondRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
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
      const res = await app.request("/api/borrowings");
      expect(res.status).toBe(401);
    });

    it("should reject non-admin request with 403 Forbidden", async () => {
      const res = await app.request("/api/borrowings", {
        headers: { cookie: userCookie },
      });
      expect(res.status).toBe(403);
    });

    it("should return 200 and borrowings list for admin", async () => {
      const res = await app.request("/api/borrowings", {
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
      const res = await app.request(`/api/borrowings/${crypto.randomUUID()}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: 1 }),
      });
      expect(res.status).toBe(401);
    });

    it("should reject non-admin request with 403 Forbidden", async () => {
      const res = await app.request(`/api/borrowings/${crypto.randomUUID()}/status`, {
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

      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      const patchRes = await app.request(`/api/borrowings/${borrowing.id}/status`, {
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
      const res = await app.request(`/api/borrowings/${crypto.randomUUID()}/status`, {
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
      const res = await app.request(`/api/borrowings/${crypto.randomUUID()}/status`, {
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
    it("should reject unauthenticated requests with 401", async () => {
      const activeRes = await app.request(`/api/borrowings/active/${testUser.id}`);
      expect(activeRes.status).toBe(401);

      const myRes = await app.request(`/api/borrowings/my/${testUser.id}`);
      expect(myRes.status).toBe(401);
    });

    it("should reject unauthorized user requesting another user's records with 403", async () => {
      const otherUser = await createTestUser();
      createdUserIds.push(otherUser.id);

      const activeRes = await app.request(`/api/borrowings/active/${otherUser.id}`, {
        headers: { cookie: userCookie }, // userCookie belongs to testUser
      });
      expect(activeRes.status).toBe(403);

      const myRes = await app.request(`/api/borrowings/my/${otherUser.id}`, {
        headers: { cookie: userCookie },
      });
      expect(myRes.status).toBe(403);
    });

    it("should allow user to retrieve their own active loans and history", async () => {
      const book = await createTestBook();
      createdBookIds.push(book.id);

      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      const activeRes = await app.request(`/api/borrowings/active/${testUser.id}`, {
        headers: { cookie: userCookie },
      });
      expect(activeRes.status).toBe(200);
      const activeList = (await activeRes.json()) as any[];
      expect(activeList.some((b) => b.id === borrowing.id)).toBe(true);

      const myRes = await app.request(`/api/borrowings/my/${testUser.id}`, {
        headers: { cookie: userCookie },
      });
      expect(myRes.status).toBe(200);
      const myData = (await myRes.json()) as any;
      expect(myData.books.some((b: any) => b.borrowingId === borrowing.id)).toBe(true);
    });

    it("should allow admin to view any user's active loans and history", async () => {
      const activeRes = await app.request(`/api/borrowings/active/${testUser.id}`, {
        headers: { cookie: adminCookie },
      });
      expect(activeRes.status).toBe(200);

      const myRes = await app.request(`/api/borrowings/my/${testUser.id}`, {
        headers: { cookie: adminCookie },
      });
      expect(myRes.status).toBe(200);
    });
  });

  describe("POST /borrowings/:borrowingId/cancel", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request(`/api/borrowings/550e8400-e29b-41d4-a716-446655440000/cancel`, {
        method: "POST",
      });
      expect(res.status).toBe(401);
    });

    it("should allow patron to cancel their own pending request and restore inventory", async () => {
      const book = await createTestBook({ totalCopies: 3, availableCopies: 2 });
      createdBookIds.push(book.id);

      // Create borrowing (status = 0, availableCopies becomes 1)
      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      expect(createRes.status).toBe(201);
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      // Patron cancels their request
      const cancelRes = await app.request(`/api/borrowings/${borrowing.id}/cancel`, {
        method: "POST",
        headers: { cookie: userCookie },
      });
      expect(cancelRes.status).toBe(200);
      const cancelled = (await cancelRes.json()) as any;
      expect(cancelled.status).toBe(5); // Rejected / Cancelled

      // Check book inventory restored to 2
      const bookRes = await app.request(`/api/books/${book.id}`);
      const bookData = (await bookRes.json()) as any;
      expect(bookData.availableCopies).toBe(2);
    });

    it("should forbid patron from cancelling another patron's request with 403", async () => {
      const otherUser = await createTestUser();
      createdUserIds.push(otherUser.id);
      const otherCookie = await createTestAuthCookie({ role: 0, userId: otherUser.id });

      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      // otherUser tries to cancel testUser's borrowing
      const cancelRes = await app.request(`/api/borrowings/${borrowing.id}/cancel`, {
        method: "POST",
        headers: { cookie: otherCookie },
      });
      expect(cancelRes.status).toBe(403);
    });

    it("should reject cancel if borrowing is not in Requested (0) status", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      // Transition to Borrowed (2)
      await app.request(`/api/borrowings/${borrowing.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: adminCookie,
        },
        body: JSON.stringify({ status: 2 }),
      });

      // Attempt to cancel an active borrowed loan
      const cancelRes = await app.request(`/api/borrowings/${borrowing.id}/cancel`, {
        method: "POST",
        headers: { cookie: userCookie },
      });
      expect(cancelRes.status).toBe(409);
    });

    it("should allow admin to cancel a pending patron request", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      // Admin cancels
      const cancelRes = await app.request(`/api/borrowings/${borrowing.id}/cancel`, {
        method: "POST",
        headers: { cookie: adminCookie },
      });
      expect(cancelRes.status).toBe(200);
      const cancelled = (await cancelRes.json()) as any;
      expect(cancelled.status).toBe(5);
    });
  });

  describe("POST /borrowings/:borrowingId/renew", () => {
    it("should reject unauthenticated renewal with 401", async () => {
      const res = await app.request(`/api/borrowings/550e8400-e29b-41d4-a716-446655440000/renew`, {
        method: "POST",
      });
      expect(res.status).toBe(401);
    });

    it("should allow patron to renew their active borrowed book extending due date by 7 days", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      // Create borrowing
      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      // Transition to Borrowed (2)
      const borrowRes = await app.request(`/api/borrowings/${borrowing.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: adminCookie,
        },
        body: JSON.stringify({ status: 2 }),
      });
      const activeBorrowing = (await borrowRes.json()) as any;
      const initialDueDate = new Date(activeBorrowing.dueDate).getTime();

      // Patron renews the loan
      const renewRes = await app.request(`/api/borrowings/${borrowing.id}/renew`, {
        method: "POST",
        headers: { cookie: userCookie },
      });
      expect(renewRes.status).toBe(200);
      const renewed = (await renewRes.json()) as any;
      expect(renewed.renewalCount).toBe(1);

      const newDueDate = new Date(renewed.dueDate).getTime();
      const differenceInDays = Math.round((newDueDate - initialDueDate) / (1000 * 60 * 60 * 24));
      expect(differenceInDays).toBe(7);
    });

    it("should forbid patron from renewing another patron's loan with 403", async () => {
      const otherUser = await createTestUser();
      createdUserIds.push(otherUser.id);
      const otherCookie = await createTestAuthCookie({ role: 0, userId: otherUser.id });

      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      await app.request(`/api/borrowings/${borrowing.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: adminCookie,
        },
        body: JSON.stringify({ status: 2 }),
      });

      // otherUser tries to renew testUser's loan
      const renewRes = await app.request(`/api/borrowings/${borrowing.id}/renew`, {
        method: "POST",
        headers: { cookie: otherCookie },
      });
      expect(renewRes.status).toBe(403);
    });

    it("should prevent renewing beyond the maximum allowed limit (limit: 1)", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      await app.request(`/api/borrowings/${borrowing.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: adminCookie,
        },
        body: JSON.stringify({ status: 2 }),
      });

      // First renewal succeeds
      const firstRenew = await app.request(`/api/borrowings/${borrowing.id}/renew`, {
        method: "POST",
        headers: { cookie: userCookie },
      });
      expect(firstRenew.status).toBe(200);

      // Second renewal must fail with 409
      const secondRenew = await app.request(`/api/borrowings/${borrowing.id}/renew`, {
        method: "POST",
        headers: { cookie: userCookie },
      });
      expect(secondRenew.status).toBe(409);
    });

    it("should reject renewal if loan is not currently Borrowed (2)", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      // Attempt to renew a Requested (0) record
      const renewRes = await app.request(`/api/borrowings/${borrowing.id}/renew`, {
        method: "POST",
        headers: { cookie: userCookie },
      });
      expect(renewRes.status).toBe(409);
    });

    it("should allow admin to renew any patron's loan", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      const createRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          userId: testUser.id,
          bookId: book.id,
        }),
      });
      const borrowing = (await createRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      await app.request(`/api/borrowings/${borrowing.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: adminCookie,
        },
        body: JSON.stringify({ status: 2 }),
      });

      // Admin renews
      const renewRes = await app.request(`/api/borrowings/${borrowing.id}/renew`, {
        method: "POST",
        headers: { cookie: adminCookie },
      });
      expect(renewRes.status).toBe(200);
      const renewed = (await renewRes.json()) as any;
      expect(renewed.renewalCount).toBe(1);
    });
  });
});
