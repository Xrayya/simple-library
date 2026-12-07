import { and, count, desc, eq, inArray, lte, sql, sum } from "drizzle-orm";
import { db } from "../db/db";
import { books, borrowings, users } from "../db/schema";

export interface PatronStats {
  activeLoansCount: number;
  maxActiveLoans: number;
  lifetimeLoansCount: number;
  returnedCount: number;
  returnedOnTimeCount: number;
  overdueCount: number;
  onTimeRate: number;
  favoriteCategory: string | null;
  categoryBreakdown: { category: string; count: number; percentage: number }[];
  earliestDueDate: string | null;
  earliestDueBookTitle: string | null;
  isOverdue: boolean;
}

export interface AdminStats {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  inventoryUtilizationRate: number;
  zeroStockBooksCount: number;
  statusCounts: {
    requested: number;
    readyToPickUp: number;
    borrowed: number;
    returned: number;
    overdue: number;
    rejected: number;
  };
  totalActiveLoans: number;
  topBorrowedBooks: {
    bookId: string;
    title: string;
    publisher: string;
    category: string;
    coverImage: string;
    borrowCount: number;
  }[];
  categoryBreakdown: {
    category: string;
    totalBooks: number;
    borrowCount: number;
  }[];
  totalPatrons: number;
  activePatronsCount: number;
}

const MAX_ACTIVE_LOANS_PER_USER = 5;

export async function getPatronStats(userId: string): Promise<PatronStats> {
  const userBorrowings = await db
    .select({
      id: borrowings.id,
      status: borrowings.status,
      dueDate: borrowings.dueDate,
      returnedDate: borrowings.returnedDate,
      bookTitle: books.title,
      categoryName: books.categoryName,
    })
    .from(borrowings)
    .innerJoin(books, eq(borrowings.bookId, books.id))
    .where(eq(borrowings.userId, userId));

  const now = new Date();
  const lifetimeLoansCount = userBorrowings.length;

  const activeLoans = userBorrowings.filter((b) =>
    [0, 1, 2, 4].includes(b.status),
  );
  const activeLoansCount = activeLoans.length;

  const overdueLoans = userBorrowings.filter(
    (b) =>
      b.status === 4 ||
      (b.status === 2 && b.dueDate !== null && new Date(b.dueDate) < now),
  );
  const overdueCount = overdueLoans.length;
  const isOverdue = overdueCount > 0;

  const returnedLoans = userBorrowings.filter((b) => b.status === 3);
  const returnedCount = returnedLoans.length;

  const returnedOnTimeLoans = returnedLoans.filter((b) => {
    if (!b.dueDate || !b.returnedDate) return true;
    return new Date(b.returnedDate) <= new Date(b.dueDate);
  });
  const returnedOnTimeCount = returnedOnTimeLoans.length;
  const onTimeRate =
    returnedCount > 0
      ? Math.round((returnedOnTimeCount / returnedCount) * 100)
      : 100;

  // Find earliest upcoming due date among active borrowed items
  const activeBorrowedItems = userBorrowings.filter(
    (b) => [1, 2].includes(b.status) && b.dueDate !== null,
  );
  activeBorrowedItems.sort(
    (a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime(),
  );

  const earliest = activeBorrowedItems[0];
  const earliestDueDate = earliest?.dueDate
    ? earliest.dueDate.toISOString()
    : null;
  const earliestDueBookTitle = earliest?.bookTitle ?? null;

  // Category breakdown
  const categoryCounts = new Map<string, number>();
  for (const b of userBorrowings) {
    const cat = b.categoryName || "Uncategorized";
    categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
  }

  const categoryBreakdown = Array.from(categoryCounts.entries())
    .map(([category, count]) => ({
      category,
      count,
      percentage:
        lifetimeLoansCount > 0
          ? Math.round((count / lifetimeLoansCount) * 100)
          : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const favoriteCategory = categoryBreakdown[0]?.category ?? null;

  return {
    activeLoansCount,
    maxActiveLoans: MAX_ACTIVE_LOANS_PER_USER,
    lifetimeLoansCount,
    returnedCount,
    returnedOnTimeCount,
    overdueCount,
    onTimeRate,
    favoriteCategory,
    categoryBreakdown,
    earliestDueDate,
    earliestDueBookTitle,
    isOverdue,
  };
}

export async function getAdminStats(): Promise<AdminStats> {
  const [booksSummary] = await db
    .select({
      totalBooks: count(),
      totalCopies: sum(books.totalCopies),
      availableCopies: sum(books.availableCopies),
      zeroStockBooksCount: sql<number>`COALESCE(count(CASE WHEN ${books.availableCopies} = 0 THEN 1 END), 0)::int`,
    })
    .from(books);

  const totalBooks = Number(booksSummary?.totalBooks ?? 0);
  const totalCopies = Number(booksSummary?.totalCopies ?? 0);
  const availableCopies = Number(booksSummary?.availableCopies ?? 0);
  const borrowedCopies = Math.max(0, totalCopies - availableCopies);
  const inventoryUtilizationRate =
    totalCopies > 0 ? Math.round((borrowedCopies / totalCopies) * 100) : 0;
  const zeroStockBooksCount = Number(booksSummary?.zeroStockBooksCount ?? 0);

  // Status breakdown
  const statusResults = await db
    .select({
      status: borrowings.status,
      count: count(),
    })
    .from(borrowings)
    .groupBy(borrowings.status);

  const statusMap = new Map<number, number>();
  for (const row of statusResults) {
    statusMap.set(row.status, Number(row.count));
  }

  // Account for items currently overdue past dueDate
  const [overduePending] = await db
    .select({ count: count() })
    .from(borrowings)
    .where(and(eq(borrowings.status, 2), lte(borrowings.dueDate, new Date())));

  const overduePendingCount = Number(overduePending?.count ?? 0);
  const baseBorrowed = statusMap.get(2) ?? 0;
  const actualBorrowed = Math.max(0, baseBorrowed - overduePendingCount);
  const actualOverdue = (statusMap.get(4) ?? 0) + overduePendingCount;

  const statusCounts = {
    requested: statusMap.get(0) ?? 0,
    readyToPickUp: statusMap.get(1) ?? 0,
    borrowed: actualBorrowed,
    returned: statusMap.get(3) ?? 0,
    overdue: actualOverdue,
    rejected: statusMap.get(5) ?? 0,
  };

  const totalActiveLoans =
    statusCounts.requested +
    statusCounts.readyToPickUp +
    statusCounts.borrowed +
    statusCounts.overdue;

  // Top 5 borrowed books
  const topBooks = await db
    .select({
      bookId: books.id,
      title: books.title,
      publisher: books.publisher,
      category: books.categoryName,
      coverImage: books.coverUrl,
      borrowCount: count(borrowings.id),
    })
    .from(borrowings)
    .innerJoin(books, eq(borrowings.bookId, books.id))
    .groupBy(
      books.id,
      books.title,
      books.publisher,
      books.categoryName,
      books.coverUrl,
    )
    .orderBy(desc(count(borrowings.id)))
    .limit(5);

  const topBorrowedBooks = topBooks.map((b) => ({
    bookId: b.bookId,
    title: b.title,
    publisher: b.publisher,
    category: b.category,
    coverImage: b.coverImage ?? "",
    borrowCount: Number(b.borrowCount),
  }));

  // Category breakdown
  const categoryResults = await db
    .select({
      category: books.categoryName,
      totalBooks: count(books.id),
      borrowCount: count(borrowings.id),
    })
    .from(books)
    .leftJoin(borrowings, eq(books.id, borrowings.bookId))
    .groupBy(books.categoryName)
    .orderBy(desc(count(borrowings.id)));

  const categoryBreakdown = categoryResults.map((c) => ({
    category: c.category,
    totalBooks: Number(c.totalBooks),
    borrowCount: Number(c.borrowCount),
  }));

  // Patron engagement
  const [totalPatronsResult] = await db
    .select({ count: count() })
    .from(users)
    .where(eq(users.role, 0));

  const [activePatronsResult] = await db
    .select({
      count: sql<number>`COALESCE(count(DISTINCT ${borrowings.userId}), 0)::int`,
    })
    .from(borrowings)
    .where(inArray(borrowings.status, [0, 1, 2, 4]));

  const totalPatrons = Number(totalPatronsResult?.count ?? 0);
  const activePatronsCount = Number(activePatronsResult?.count ?? 0);

  return {
    totalBooks,
    totalCopies,
    availableCopies,
    borrowedCopies,
    inventoryUtilizationRate,
    zeroStockBooksCount,
    statusCounts,
    totalActiveLoans,
    topBorrowedBooks,
    categoryBreakdown,
    totalPatrons,
    activePatronsCount,
  };
}
