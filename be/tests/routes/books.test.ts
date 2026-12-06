import { describe, it, expect, afterEach } from "bun:test";
import app from "../../src/index";
import { cleanupTestData, createTestBook } from "../test-utils";

describe("Books Routes Integration", () => {
  const createdBookIds: string[] = [];

  afterEach(async () => {
    if (createdBookIds.length > 0) {
      await cleanupTestData({ bookIds: [...createdBookIds] });
      createdBookIds.length = 0;
    }
  });

  describe("GET /books", () => {
    it("should return 200 with list of books and total count", async () => {
      const book = await createTestBook({ title: "Route Test Book" });
      createdBookIds.push(book.id);

      const res = await app.request(`/books?title=${encodeURIComponent("Route Test Book")}`);
      expect(res.status).toBe(200);

      const data = (await res.json()) as { books: any[]; totalBookCount: number };
      expect(data.books).toBeDefined();
      expect(data.totalBookCount).toBeGreaterThanOrEqual(1);
      expect(data.books.some((b) => b.id === book.id)).toBe(true);
    });

    it("should reject invalid query params with 400", async () => {
      const res = await app.request("/books?pageIndex=-5");
      expect(res.status).toBe(400);
    });
  });

  describe("POST /books", () => {
    it("should create a book and return 201 Created", async () => {
      const payload = {
        title: "Integration Book",
        publisher: "Acme Publishing",
        year: 2024,
        edition: 1,
        description: "Integration test description",
        categoryName: "Science",
        totalCopies: 4,
      };

      const res = await app.request("/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      expect(res.status).toBe(201);
      const data = (await res.json()) as any;
      expect(data.id).toBeDefined();
      expect(data.title).toBe(payload.title);
      expect(data.totalCopies).toBe(4);
      expect(data.availableCopies).toBe(4);
      createdBookIds.push(data.id);
    });

    it("should return 400 when required fields are missing", async () => {
      const invalidPayload = {
        title: "Missing fields book",
      };

      const res = await app.request("/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invalidPayload),
      });

      expect(res.status).toBe(400);
      const data = (await res.json()) as any;
      expect(data.error).toBeDefined();
    });
  });

  describe("GET /books/:bookId", () => {
    it("should return 200 and book details", async () => {
      const book = await createTestBook();
      createdBookIds.push(book.id);

      const res = await app.request(`/books/${book.id}`);
      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.id).toBe(book.id);
    });

    it("should return 400 for malformed UUID", async () => {
      const res = await app.request("/books/not-a-valid-uuid");
      expect(res.status).toBe(400);
    });

    it("should return 404 for non-existent UUID", async () => {
      const randomUuid = crypto.randomUUID();
      const res = await app.request(`/books/${randomUuid}`);
      expect(res.status).toBe(404);
    });
  });

  describe("PUT /books/:bookId", () => {
    it("should update book and return 200", async () => {
      const book = await createTestBook({ title: "Pre-update Title" });
      createdBookIds.push(book.id);

      const res = await app.request(`/books/${book.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Post-update Title" }),
      });

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.title).toBe("Post-update Title");
    });
  });

  describe("DELETE /books/:bookId", () => {
    it("should delete book and return 200", async () => {
      const book = await createTestBook();

      const res = await app.request(`/books/${book.id}`, {
        method: "DELETE",
      });

      expect(res.status).toBe(200);
      const data = (await res.json()) as any;
      expect(data.success).toBe(true);
    });
  });
});
