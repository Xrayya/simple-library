import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import app from "../../src/index";
import {
  cleanupTestData,
  createTestAuthCookie,
  createTestBook,
  createTestUser,
} from "../test-utils";

describe("Users Routes Integration", () => {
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

  describe("GET /users/:userId", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request(`/api/users/${testUser.id}`);
      expect(res.status).toBe(401);
    });

    it("should reject standard user with 403 Forbidden", async () => {
      const res = await app.request(`/api/users/${testUser.id}`, {
        headers: { cookie: userCookie },
      });
      expect(res.status).toBe(403);
    });

    it("should return user details for admin", async () => {
      const res = await app.request(`/api/users/${testUser.id}`, {
        headers: { cookie: adminCookie },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.id).toBe(testUser.id);
      expect(data.email).toBe(testUser.email);
    });
  });

  describe("DELETE /users/:userId", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request(`/api/users/${testUser.id}`, {
        method: "DELETE",
      });
      expect(res.status).toBe(401);
    });

    it("should reject standard user with 403 Forbidden", async () => {
      const res = await app.request(`/api/users/${testUser.id}`, {
        method: "DELETE",
        headers: { cookie: userCookie },
      });
      expect(res.status).toBe(403);
    });

    it("should prevent deleting a user that has active loans (409 Conflict)", async () => {
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      // Borrow a book
      const borrowRes = await app.request("/api/borrowings", {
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
      expect(borrowRes.status).toBe(201);
      const borrowing = (await borrowRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      // Attempt to delete user
      const deleteRes = await app.request(`/api/users/${testUser.id}`, {
        method: "DELETE",
        headers: { cookie: adminCookie },
      });
      expect(deleteRes.status).toBe(409);
    });

    it("should successfully delete a user without active loans", async () => {
      const targetUser = await createTestUser();
      // do not add to createdUserIds since it will be deleted

      const deleteRes = await app.request(`/api/users/${targetUser.id}`, {
        method: "DELETE",
        headers: { cookie: adminCookie },
      });
      expect(deleteRes.status).toBe(200);

      // Verify user is gone
      const getRes = await app.request(`/api/users/${targetUser.id}`, {
        headers: { cookie: adminCookie },
      });
      expect(getRes.status).toBe(404);
    });
  });

  describe("GET /users", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request("/api/users");
      expect(res.status).toBe(401);
    });

    it("should reject standard user with 403 Forbidden", async () => {
      const res = await app.request("/api/users", {
        headers: { cookie: userCookie },
      });
      expect(res.status).toBe(403);
    });

    it("should return paginated list of users for admin", async () => {
      const res = await app.request("/api/users?pageIndex=0&pageSize=100", {
        headers: { cookie: adminCookie },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as { users: any[]; totalCount: number };
      expect(Array.isArray(data.users)).toBe(true);
      expect(data.totalCount).toBeGreaterThanOrEqual(1);

      const found = data.users.find((u) => u.id === testUser.id);
      expect(found).toBeDefined();
      expect(found.email).toBe(testUser.email);
      expect(found.activeLoansCount).toBe(0);
    });

    it("should filter users by searchString and accurately reflect activeLoansCount", async () => {
      // Create a book and loan for testUser
      const book = await createTestBook();
      createdBookIds.push(book.id);

      const borrowRes = await app.request("/api/borrowings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          bookId: book.id,
          userId: testUser.id,
        }),
      });
      expect(borrowRes.status).toBe(201);
      const borrowing = (await borrowRes.json()) as any;
      createdBorrowingIds.push(borrowing.id);

      // Search by testUser email
      const res = await app.request(`/api/users?searchString=${encodeURIComponent(testUser.email!)}`, {
        headers: { cookie: adminCookie },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as { users: any[]; totalCount: number };
      expect(data.users.length).toBeGreaterThanOrEqual(1);
      const userItem = data.users.find((u) => u.id === testUser.id);
      expect(userItem).toBeDefined();
      expect(userItem.activeLoansCount).toBe(1);
    });

    it("should filter users by role", async () => {
      const res = await app.request("/api/users?role=1", {
        headers: { cookie: adminCookie },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as { users: any[]; totalCount: number };
      for (const u of data.users) {
        expect(u.role).toBe(1);
      }
    });
  });

  describe("GET /users/me", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request("/api/users/me");
      expect(res.status).toBe(401);
    });

    it("should return authenticated user profile with active loans count", async () => {
      const res = await app.request("/api/users/me", {
        headers: { cookie: userCookie },
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.id).toBe(testUser.id);
      expect(data.email).toBe(testUser.email);
      expect(data.name).toBe(testUser.name);
      expect(data.activeLoansCount).toBe(0);
    });
  });

  describe("PATCH /users/me", () => {
    it("should reject unauthenticated request with 401", async () => {
      const res = await app.request("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "New Name" }),
      });
      expect(res.status).toBe(401);
    });

    it("should reject invalid name with 400", async () => {
      const res = await app.request("/api/users/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({ name: "A" }),
      });
      expect(res.status).toBe(400);
    });

    it("should successfully update user name and image", async () => {
      const res = await app.request("/api/users/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          cookie: userCookie,
        },
        body: JSON.stringify({
          name: "Updated Name",
          image: "https://example.com/avatar.jpg",
        }),
      });
      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.id).toBe(testUser.id);
      expect(data.name).toBe("Updated Name");
      expect(data.image).toBe("https://example.com/avatar.jpg");
    });
  });
});
