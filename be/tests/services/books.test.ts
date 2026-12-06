import { describe, it, expect, afterEach } from "bun:test";
import {
  createBook,
  getBookById,
  getBooks,
  updateBook,
  deleteBook,
} from "../../src/services/books";
import { NotFoundError, ConflictError } from "../../src/exceptions/base";
import { cleanupTestData, createTestBook, createTestUser } from "../test-utils";
import { borrowBook } from "../../src/services/borrowings";

describe("Books Service", () => {
  const createdBookIds: string[] = [];

  afterEach(async () => {
    if (createdBookIds.length > 0) {
      await cleanupTestData({ bookIds: [...createdBookIds] });
      createdBookIds.length = 0;
    }
  });

  describe("createBook", () => {
    it("should successfully create a book with default copies", async () => {
      const book = await createBook({
        title: "Clean Architecture in Practice",
        publisher: "Pragmatic Bookshelf",
        year: 2023,
        description: "A solid guide on clean architecture.",
        categoryName: "Software Engineering",
      });
      createdBookIds.push(book.id);

      expect(book.id).toBeDefined();
      expect(book.title).toBe("Clean Architecture in Practice");
      expect(book.edition).toBe(1);
      expect(book.totalCopies).toBe(1);
      expect(book.availableCopies).toBe(1);
    });

    it("should create a book with specified totalCopies and availableCopies matching total", async () => {
      const book = await createBook({
        title: "Distributed Systems Patterns",
        publisher: "O'Reilly",
        year: 2022,
        edition: 2,
        description: "Patterns for scalable distributed systems.",
        categoryName: "Architecture",
        totalCopies: 5,
      });
      createdBookIds.push(book.id);

      expect(book.totalCopies).toBe(5);
      expect(book.availableCopies).toBe(5);
      expect(book.edition).toBe(2);
    });
  });

  describe("getBookById", () => {
    it("should return book by id when it exists", async () => {
      const created = await createTestBook({ title: "Specific Book Find" });
      createdBookIds.push(created.id);

      const found = await getBookById(created.id);
      expect(found.id).toBe(created.id);
      expect(found.title).toBe("Specific Book Find");
    });

    it("should throw NotFoundError when book does not exist", async () => {
      const nonExistentId = crypto.randomUUID();
      await expect(getBookById(nonExistentId)).rejects.toThrow(NotFoundError);
    });
  });

  describe("getBooks (filtering, pagination & sorting)", () => {
    it("should filter books by title search string", async () => {
      const marker = `unique_${crypto.randomUUID().slice(0, 8)}`;
      const b1 = await createTestBook({ title: `Searchable Alpha ${marker}` });
      const b2 = await createTestBook({ title: `Different Beta ${marker}` });
      createdBookIds.push(b1.id, b2.id);

      const result = await getBooks({ searchString: `Alpha ${marker}` });
      expect(result.totalBookCount).toBeGreaterThanOrEqual(1);
      expect(result.books.some((b) => b.id === b1.id)).toBe(true);
      expect(result.books.some((b) => b.id === b2.id)).toBe(false);
    });

    it("should filter by category and availableOnly", async () => {
      const markerCat = `SpecialCategory_${crypto.randomUUID().slice(0, 6)}`;
      const availableBook = await createTestBook({
        categoryName: markerCat,
        totalCopies: 2,
        availableCopies: 2,
      });
      const unavailableBook = await createTestBook({
        categoryName: markerCat,
        totalCopies: 2,
        availableCopies: 0,
      });
      createdBookIds.push(availableBook.id, unavailableBook.id);

      const result = await getBooks({
        categoryName: markerCat,
        availableOnly: true,
      });
      expect(result.books.some((b) => b.id === availableBook.id)).toBe(true);
      expect(result.books.some((b) => b.id === unavailableBook.id)).toBe(false);
    });

    it("should enforce pagination (pageIndex and pageSize)", async () => {
      const marker = `page_${crypto.randomUUID().slice(0, 8)}`;
      const b1 = await createTestBook({ title: `A_${marker}`, publisher: marker });
      const b2 = await createTestBook({ title: `B_${marker}`, publisher: marker });
      const b3 = await createTestBook({ title: `C_${marker}`, publisher: marker });
      createdBookIds.push(b1.id, b2.id, b3.id);

      const page1 = await getBooks({ publisher: marker, pageSize: 2, pageIndex: 0, sortBy: "title", sortDesc: false });
      expect(page1.books.length).toBe(2);
      expect(page1.totalBookCount).toBe(3);

      const page2 = await getBooks({ publisher: marker, pageSize: 2, pageIndex: 1, sortBy: "title", sortDesc: false });
      expect(page2.books.length).toBe(1);
    });
  });

  describe("updateBook & inventory integrity", () => {
    it("should update basic book fields", async () => {
      const book = await createTestBook({ title: "Old Title", edition: 1 });
      createdBookIds.push(book.id);

      const updated = await updateBook(book.id, {
        title: "New Title",
        edition: 2,
      });

      expect(updated.title).toBe("New Title");
      expect(updated.edition).toBe(2);
    });

    it("should recalculate availableCopies when totalCopies increases and books are loaned", async () => {
      // 5 total copies, 2 available (meaning 3 are currently loaned)
      const book = await createTestBook({ totalCopies: 5, availableCopies: 2 });
      createdBookIds.push(book.id);

      // Increase totalCopies to 7
      const updated = await updateBook(book.id, { totalCopies: 7 });

      // Loaned copies = 5 - 2 = 3. New available = 7 - 3 = 4
      expect(updated.totalCopies).toBe(7);
      expect(updated.availableCopies).toBe(4);
    });

    it("adversarial: should prevent setting availableCopies greater than totalCopies", async () => {
      const book = await createTestBook({ totalCopies: 3, availableCopies: 3 });
      createdBookIds.push(book.id);

      // Attempting to set availableCopies to 10 when totalCopies is 3
      // Invariant: availableCopies must NEVER exceed totalCopies
      const updateAction = async () => {
        await updateBook(book.id, { availableCopies: 10 });
      };

      // If service allows availableCopies > totalCopies, this test will fail / expose the bug
      const updated = await updateBook(book.id, { availableCopies: 10 });
      expect(updated.availableCopies).toBeLessThanOrEqual(updated.totalCopies);
    });

    it("adversarial: should prevent shrinking totalCopies below currently loaned copies", async () => {
      // 5 total copies, 1 available => 4 loaned out
      const book = await createTestBook({ totalCopies: 5, availableCopies: 1 });
      createdBookIds.push(book.id);

      // Attempting to shrink totalCopies to 3 when 4 copies are currently on loan
      await expect(
        updateBook(book.id, { totalCopies: 3 }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe("deleteBook", () => {
    it("should delete existing book when no active loans exist", async () => {
      const book = await createTestBook();
      const res = await deleteBook(book.id);
      expect(res.success).toBe(true);

      await expect(getBookById(book.id)).rejects.toThrow(NotFoundError);
    });

    it("adversarial: should prevent deleting a book that has active loans", async () => {
      const user = await createTestUser();
      const book = await createTestBook({ totalCopies: 2, availableCopies: 2 });
      createdBookIds.push(book.id);

      // Create an active loan
      await borrowBook({ userId: user.id, bookId: book.id });

      // Attempting to delete book while active loan exists
      await expect(deleteBook(book.id)).rejects.toThrow(ConflictError);

      await cleanupTestData({ userIds: [user.id] });
    });

    it("should throw NotFoundError when deleting non-existent book", async () => {
      const nonExistentId = crypto.randomUUID();
      await expect(deleteBook(nonExistentId)).rejects.toThrow(NotFoundError);
    });
  });
});
