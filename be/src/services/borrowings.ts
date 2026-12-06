import { and, asc, count, desc, eq, gt, ilike, inArray, lt, or, sql, type SQL } from "drizzle-orm";
import { db } from "../db/db";
import { books, borrowings, users } from "../db/schema";
import { ConflictError, ForbiddenError, NotFoundError } from "../exceptions/base";

export type AdminBorrowingResult = {
  id: string;
  userId: string;
  bookId: string;
  status: number;
  renewalCount: number;
  requestDate: string;
  borrowedDate?: string;
  dueDate?: string;
  returnedDate?: string;
  bookTitle: string;
  bookPublisher: string;
  userName: string;
  userEmail: string;
};

export type BorrowedBookResult = {
  id: string;
  title: string;
  publisher: string;
  year: number;
  edition: number;
  description: string;
  categoryName: string;
  coverUrl: string;
  totalCopies: number;
  availableCopies: number;
  borrowingId: string;
  status: number;
  renewalCount: number;
  requestDate: string;
  borrowedDate?: string;
  dueDate?: string;
  returnedDate?: string;
};

// Check and mark overdue borrowings
async function updateOverdueBorrowings(tx?: any) {
  const executor = tx || db;
  const now = new Date();
  await executor
    .update(borrowings)
    .set({ status: 4, updatedAt: now })
    .where(and(eq(borrowings.status, 2), lt(borrowings.dueDate, now)));
}

export const MAX_ACTIVE_LOANS_PER_USER = 5;

export async function borrowBook({
  userId,
  bookId,
}: {
  userId: string;
  bookId: string;
}) {
  return await db.transaction(async (tx) => {
    await updateOverdueBorrowings(tx);

    const [book] = await tx
      .select()
      .from(books)
      .where(eq(books.id, bookId))
      .limit(1);
    if (!book) {
      throw new NotFoundError("Book not found");
    }

    // Active statuses: 0 (Requested), 1 (ReadyToPickUp), 2 (Borrowed), 4 (Overdue)
    const userActiveBorrowings = await tx
      .select()
      .from(borrowings)
      .where(
        and(
          eq(borrowings.userId, userId),
          inArray(borrowings.status, [0, 1, 2, 4]),
        ),
      );

    const hasOverdue = userActiveBorrowings.some((b) => b.status === 4);
    if (hasOverdue) {
      throw new ConflictError(
        "You have overdue books. Please return all overdue books before borrowing new ones.",
      );
    }

    if (userActiveBorrowings.length >= MAX_ACTIVE_LOANS_PER_USER) {
      throw new ConflictError(
        `You have reached the maximum allowed active loans (${MAX_ACTIVE_LOANS_PER_USER} books). Please return a book before requesting another.`,
      );
    }

    const hasSameBook = userActiveBorrowings.some((b) => b.bookId === bookId);
    if (hasSameBook) {
      throw new ConflictError(
        "You already have an active borrowing request or loan for this book",
      );
    }

    // Atomic decrement: only succeed if availableCopies > 0
    const [updatedBook] = await tx
      .update(books)
      .set({
        availableCopies: sql`${books.availableCopies} - 1`,
        updatedAt: new Date(),
      })
      .where(and(eq(books.id, bookId), gt(books.availableCopies, 0)))
      .returning();

    if (!updatedBook) {
      throw new ConflictError("No copies available for borrowing");
    }

    // Insert borrowing with partial unique index race guard
    try {
      const [newBorrowing] = await tx
        .insert(borrowings)
        .values({
          userId,
          bookId,
          status: 0, // Requested
          requestDate: new Date(),
        })
        .returning();

      return newBorrowing;
    } catch (err: any) {
      if (
        err?.code === "23505" ||
        err?.message?.includes("unique_active_user_book_borrowing")
      ) {
        throw new ConflictError(
          "You already have an active borrowing request or loan for this book",
        );
      }
      throw err;
    }
  });
}

export async function getUserActiveBorrowings(userId: string) {
  await updateOverdueBorrowings();
  const rows = await db
    .select()
    .from(borrowings)
    .where(
      and(
        eq(borrowings.userId, userId),
        inArray(borrowings.status, [0, 1, 2, 4]),
      ),
    );

  return rows.map((b) => ({
    id: b.id,
    userId: b.userId,
    bookId: b.bookId,
    status: b.status,
    renewalCount: b.renewalCount,
    requestDate: b.requestDate.toISOString(),
    borrowedDate: b.borrowedDate?.toISOString() ?? undefined,
    dueDate: b.dueDate?.toISOString() ?? undefined,
    returnedDate: b.returnedDate?.toISOString() ?? undefined,
  }));
}

export async function getUserBorrowedBooks(
  userId: string,
  query?: {
    searchString?: string;
    pageIndex?: number;
    pageSize?: number;
    sortBy?: string;
    sortDesc?: boolean;
  },
): Promise<{ books: BorrowedBookResult[]; totalBookCount: number }> {
  await updateOverdueBorrowings();

  const conditions: SQL[] = [eq(borrowings.userId, userId)];

  if (query?.searchString) {
    const term = `%${query.searchString.trim()}%`;
    conditions.push(or(ilike(books.title, term), ilike(books.description, term))!);
  }

  const whereCondition = and(...conditions);

  const [countResult] = await db
    .select({ total: count() })
    .from(borrowings)
    .innerJoin(books, eq(borrowings.bookId, books.id))
    .where(whereCondition);

  const totalBookCount = Number(countResult?.total ?? 0);

  let orderClause = desc(borrowings.requestDate);
  if (query?.sortBy) {
    const isDesc = Boolean(query.sortDesc);
    switch (query.sortBy) {
      case "title":
        orderClause = isDesc ? desc(books.title) : asc(books.title);
        break;
      case "year":
        orderClause = isDesc ? desc(books.year) : asc(books.year);
        break;
      case "status":
        orderClause = isDesc ? desc(borrowings.status) : asc(borrowings.status);
        break;
      default:
        orderClause = isDesc ? desc(borrowings.requestDate) : asc(borrowings.requestDate);
        break;
    }
  }

  const pageIndex = query?.pageIndex ?? 0;
  const pageSize = query?.pageSize ?? 10;

  const rows = await db
    .select({
      id: books.id,
      title: books.title,
      publisher: books.publisher,
      year: books.year,
      edition: books.edition,
      description: books.description,
      categoryName: books.categoryName,
      coverUrl: books.coverUrl,
      totalCopies: books.totalCopies,
      availableCopies: books.availableCopies,
      borrowingId: borrowings.id,
      status: borrowings.status,
      renewalCount: borrowings.renewalCount,
      requestDate: borrowings.requestDate,
      borrowedDate: borrowings.borrowedDate,
      dueDate: borrowings.dueDate,
      returnedDate: borrowings.returnedDate,
    })
    .from(borrowings)
    .innerJoin(books, eq(borrowings.bookId, books.id))
    .where(whereCondition)
    .orderBy(orderClause)
    .limit(pageSize)
    .offset(pageIndex * pageSize);

  return {
    books: rows.map((r) => ({
      ...r,
      coverUrl: r.coverUrl ?? "",
      requestDate: r.requestDate.toISOString(),
      borrowedDate: r.borrowedDate?.toISOString() ?? undefined,
      dueDate: r.dueDate?.toISOString() ?? undefined,
      returnedDate: r.returnedDate?.toISOString() ?? undefined,
    })),
    totalBookCount,
  };
}

export async function getAdminBorrowings(query?: {
  userId?: string;
  bookId?: string;
  status?: number;
  searchString?: string;
  pageIndex?: number;
  pageSize?: number;
  sortBy?: string;
  sortDesc?: boolean;
}): Promise<{ borrowings: AdminBorrowingResult[]; totalCount: number }> {
  await updateOverdueBorrowings();

  const conditions: SQL[] = [];

  if (query?.userId) {
    conditions.push(eq(borrowings.userId, query.userId));
  }

  if (query?.bookId) {
    conditions.push(eq(borrowings.bookId, query.bookId));
  }

  if (query?.status !== undefined) {
    conditions.push(eq(borrowings.status, query.status));
  }

  if (query?.searchString) {
    const term = `%${query.searchString.trim()}%`;
    conditions.push(
      or(
        ilike(books.title, term),
        ilike(users.name, term),
        ilike(users.email, term),
      )!,
    );
  }

  const whereCondition = conditions.length > 0 ? and(...conditions) : undefined;

  const [countResult] = await db
    .select({ total: count() })
    .from(borrowings)
    .innerJoin(books, eq(borrowings.bookId, books.id))
    .innerJoin(users, eq(borrowings.userId, users.id))
    .where(whereCondition);

  const totalCount = Number(countResult?.total ?? 0);

  let orderClause = desc(borrowings.requestDate);
  if (query?.sortBy) {
    const isDesc = Boolean(query.sortDesc);
    switch (query.sortBy) {
      case "bookTitle":
        orderClause = isDesc ? desc(books.title) : asc(books.title);
        break;
      case "userName":
        orderClause = isDesc ? desc(users.name) : asc(users.name);
        break;
      case "status":
        orderClause = isDesc ? desc(borrowings.status) : asc(borrowings.status);
        break;
      case "requestDate":
        orderClause = isDesc ? desc(borrowings.requestDate) : asc(borrowings.requestDate);
        break;
      default:
        orderClause = isDesc ? desc(borrowings.requestDate) : asc(borrowings.requestDate);
        break;
    }
  }

  const pageIndex = query?.pageIndex ?? 0;
  const pageSize = query?.pageSize ?? 10;

  const rows = await db
    .select({
      id: borrowings.id,
      userId: borrowings.userId,
      bookId: borrowings.bookId,
      status: borrowings.status,
      renewalCount: borrowings.renewalCount,
      requestDate: borrowings.requestDate,
      borrowedDate: borrowings.borrowedDate,
      dueDate: borrowings.dueDate,
      returnedDate: borrowings.returnedDate,
      bookTitle: books.title,
      bookPublisher: books.publisher,
      userName: users.name,
      userEmail: users.email,
    })
    .from(borrowings)
    .innerJoin(books, eq(borrowings.bookId, books.id))
    .innerJoin(users, eq(borrowings.userId, users.id))
    .where(whereCondition)
    .orderBy(orderClause)
    .limit(pageSize)
    .offset(pageIndex * pageSize);

  return {
    borrowings: rows.map((r) => ({
      ...r,
      userName: r.userName || "Unknown User",
      userEmail: r.userEmail || "",
      requestDate: r.requestDate.toISOString(),
      borrowedDate: r.borrowedDate?.toISOString() ?? undefined,
      dueDate: r.dueDate?.toISOString() ?? undefined,
      returnedDate: r.returnedDate?.toISOString() ?? undefined,
    })),
    totalCount,
  };
}

export async function updateBorrowingStatus(
  borrowingId: string,
  newStatus: number,
) {
  return await db.transaction(async (tx) => {
    const [borrowing] = await tx
      .select()
      .from(borrowings)
      .where(eq(borrowings.id, borrowingId))
      .limit(1);

    if (!borrowing) {
      throw new NotFoundError("Borrowing record not found");
    }

    const ALLOWED_TRANSITIONS: Record<number, number[]> = {
      0: [1, 2, 5], // Requested -> ReadyToPickUp, Borrowed, Rejected
      1: [2, 5], // ReadyToPickUp -> Borrowed, Rejected
      2: [3, 4], // Borrowed -> Returned, Overdue
      4: [3], // Overdue -> Returned
      3: [], // Returned -> terminal
      5: [], // Rejected -> terminal
    };

    if (!ALLOWED_TRANSITIONS[borrowing.status]?.includes(newStatus)) {
      throw new ConflictError(
        `Cannot transition borrowing from status ${borrowing.status} to ${newStatus}`,
      );
    }

    const now = new Date();
    const updateData: Partial<typeof borrowings.$inferInsert> = {
      status: newStatus,
      updatedAt: now,
    };

    const isActive = [0, 1, 2, 4].includes(borrowing.status);

    // Status transitions
    // 2: Borrowed -> set borrowedDate & dueDate (7 days from now)
    if (newStatus === 2) {
      updateData.borrowedDate = now;
      updateData.dueDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    } else if (newStatus === 3) {
      // 3: Returned -> set returnedDate and return 1 copy to book if previously active
      updateData.returnedDate = now;
      if (isActive) {
        await tx
          .update(books)
          .set({
            availableCopies: sql`LEAST(${books.totalCopies}, ${books.availableCopies} + 1)`,
            updatedAt: now,
          })
          .where(
            and(
              eq(books.id, borrowing.bookId),
              lt(books.availableCopies, books.totalCopies),
            ),
          );
      }
    } else if (newStatus === 5) {
      // 5: Rejected -> return 1 copy to book if previously active
      if (isActive) {
        await tx
          .update(books)
          .set({
            availableCopies: sql`LEAST(${books.totalCopies}, ${books.availableCopies} + 1)`,
            updatedAt: now,
          })
          .where(
            and(
              eq(books.id, borrowing.bookId),
              lt(books.availableCopies, books.totalCopies),
            ),
          );
      }
    }

    const [updated] = await tx
      .update(borrowings)
      .set(updateData)
      .where(eq(borrowings.id, borrowingId))
      .returning();

    return {
      ...updated,
      requestDate: updated.requestDate.toISOString(),
      borrowedDate: updated.borrowedDate?.toISOString() ?? undefined,
      dueDate: updated.dueDate?.toISOString() ?? undefined,
      returnedDate: updated.returnedDate?.toISOString() ?? undefined,
    };
  });
}

export async function cancelBorrowingRequest(
  borrowingId: string,
  requestingUserId: string,
  isAdmin: boolean,
) {
  return await db.transaction(async (tx) => {
    const [borrowing] = await tx
      .select()
      .from(borrowings)
      .where(eq(borrowings.id, borrowingId))
      .limit(1);

    if (!borrowing) {
      throw new NotFoundError("Borrowing record not found");
    }

    if (!isAdmin && borrowing.userId !== requestingUserId) {
      throw new ForbiddenError("Forbidden: Cannot cancel another patron's request");
    }

    if (borrowing.status !== 0) {
      throw new ConflictError("Only pending requests can be cancelled");
    }

    const now = new Date();
    await tx
      .update(books)
      .set({
        availableCopies: sql`LEAST(${books.totalCopies}, ${books.availableCopies} + 1)`,
        updatedAt: now,
      })
      .where(
        and(
          eq(books.id, borrowing.bookId),
          lt(books.availableCopies, books.totalCopies),
        ),
      );

    const [updated] = await tx
      .update(borrowings)
      .set({
        status: 5, // Rejected / Cancelled
        updatedAt: now,
      })
      .where(eq(borrowings.id, borrowingId))
      .returning();

    return {
      ...updated,
      requestDate: updated.requestDate.toISOString(),
      borrowedDate: updated.borrowedDate?.toISOString() ?? undefined,
      dueDate: updated.dueDate?.toISOString() ?? undefined,
      returnedDate: updated.returnedDate?.toISOString() ?? undefined,
    };
  });
}

export async function renewBorrowing(
  borrowingId: string,
  requestingUserId: string,
  isAdmin: boolean,
) {
  await updateOverdueBorrowings();

  return await db.transaction(async (tx) => {
    const [borrowing] = await tx
      .select()
      .from(borrowings)
      .where(eq(borrowings.id, borrowingId))
      .limit(1);

    if (!borrowing) {
      throw new NotFoundError("Borrowing record not found");
    }

    if (!isAdmin && borrowing.userId !== requestingUserId) {
      throw new ForbiddenError("Forbidden: Cannot renew another patron's loan");
    }

    if (borrowing.status !== 2) {
      if (borrowing.status === 4) {
        throw new ConflictError(
          "Overdue loans cannot be renewed. Please return the book to the library.",
        );
      }
      throw new ConflictError("Only currently borrowed books can be renewed");
    }

    const now = new Date();
    if (borrowing.dueDate && borrowing.dueDate < now) {
      throw new ConflictError(
        "Overdue loans cannot be renewed. Please return the book to the library.",
      );
    }

    if (!isAdmin && borrowing.renewalCount >= 1) {
      throw new ConflictError(
        "Maximum renewals reached (limit: 1 renewal per loan)",
      );
    }

    const baseDueDate = borrowing.dueDate ?? now;
    const newDueDate = new Date(baseDueDate.getTime() + 7 * 24 * 60 * 60 * 1000);

    const [updated] = await tx
      .update(borrowings)
      .set({
        dueDate: newDueDate,
        renewalCount: borrowing.renewalCount + 1,
        updatedAt: now,
      })
      .where(eq(borrowings.id, borrowingId))
      .returning();

    return {
      ...updated,
      requestDate: updated.requestDate.toISOString(),
      borrowedDate: updated.borrowedDate?.toISOString() ?? undefined,
      dueDate: updated.dueDate?.toISOString() ?? undefined,
      returnedDate: updated.returnedDate?.toISOString() ?? undefined,
    };
  });
}
