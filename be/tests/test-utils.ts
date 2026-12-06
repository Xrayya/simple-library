import { db } from "../src/db/db";
import { books, borrowings, users } from "../src/db/schema";
import { inArray } from "drizzle-orm";
import { encode } from "@auth/core/jwt";
import { env } from "../src/env";

export async function createTestAuthCookie(options?: {
  role?: number;
  userId?: string;
}): Promise<string> {
  const token = await encode({
    token: {
      id: options?.userId ?? crypto.randomUUID(),
      role: options?.role ?? 1,
    },
    secret: env.AUTH_SECRET,
    salt: "authjs.session-token",
  });
  return `authjs.session-token=${token}`;
}

export async function createTestUser(override?: Partial<typeof users.$inferInsert>) {
  const uniqueId = crypto.randomUUID();
  const [user] = await db
    .insert(users)
    .values({
      name: `Test User ${uniqueId.slice(0, 8)}`,
      email: `test-${uniqueId}@example.com`,
      role: 0,
      ...override,
    })
    .returning();
  return user;
}

export async function createTestBook(override?: Partial<typeof books.$inferInsert>) {
  const uniqueId = crypto.randomUUID();
  const total = override?.totalCopies ?? 3;
  const available = override?.availableCopies ?? total;
  const [book] = await db
    .insert(books)
    .values({
      title: `Test Book ${uniqueId.slice(0, 8)}`,
      publisher: "Test Publisher",
      year: 2024,
      edition: 1,
      description: "A test book description",
      categoryName: "Technology",
      totalCopies: total,
      availableCopies: available,
      ...override,
    })
    .returning();
  return book;
}

export async function cleanupTestData(params: {
  userIds?: string[];
  bookIds?: string[];
  borrowingIds?: string[];
}) {
  const borrowingIds = (params.borrowingIds ?? []).filter(Boolean);
  const bookIds = (params.bookIds ?? []).filter(Boolean);
  const userIds = (params.userIds ?? []).filter(Boolean);

  if (borrowingIds.length > 0) {
    await db.delete(borrowings).where(inArray(borrowings.id, borrowingIds));
  }
  if (bookIds.length > 0) {
    await db.delete(borrowings).where(inArray(borrowings.bookId, bookIds));
    await db.delete(books).where(inArray(books.id, bookIds));
  }
  if (userIds.length > 0) {
    await db.delete(borrowings).where(inArray(borrowings.userId, userIds));
    await db.delete(users).where(inArray(users.id, userIds));
  }
}
