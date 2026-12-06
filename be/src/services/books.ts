import { and, asc, count, desc, eq, gt, gte, ilike, lte, or, type SQL } from "drizzle-orm";
import { db } from "../db/db";
import { books, type BookEntity } from "../db/schema";
import type { GetBooksQuery } from "../validation-schema/book";

export async function getBooks(query?: GetBooksQuery): Promise<{
  books: BookEntity[];
  totalBookCount: number;
}> {
  const conditions: SQL[] = [];

  if (query?.id) {
    conditions.push(eq(books.id, query.id));
  }

  if (query?.searchString) {
    const term = `%${query.searchString.trim()}%`;
    conditions.push(
      or(ilike(books.title, term), ilike(books.description, term))!,
    );
  }

  if (query?.title) {
    conditions.push(ilike(books.title, `%${query.title.trim()}%`));
  }

  if (query?.categoryName && query.categoryName.toLowerCase() !== "all") {
    conditions.push(ilike(books.categoryName, query.categoryName.trim()));
  }

  if (query?.publisher) {
    conditions.push(ilike(books.publisher, `%${query.publisher.trim()}%`));
  }

  if (query?.minYear !== undefined && !Number.isNaN(query.minYear)) {
    conditions.push(gte(books.year, query.minYear));
  }

  if (query?.maxYear !== undefined && !Number.isNaN(query.maxYear)) {
    conditions.push(lte(books.year, query.maxYear));
  }

  if (query?.availableOnly) {
    conditions.push(gt(books.availableCopies, 0));
  }

  const whereCondition = conditions.length > 0 ? and(...conditions) : undefined;

  let orderClause = asc(books.title);
  if (query?.sortBy) {
    const isDesc = Boolean(query.sortDesc);
    switch (query.sortBy) {
      case "title":
        orderClause = isDesc ? desc(books.title) : asc(books.title);
        break;
      case "categoryName":
        orderClause = isDesc ? desc(books.categoryName) : asc(books.categoryName);
        break;
      case "year":
        orderClause = isDesc ? desc(books.year) : asc(books.year);
        break;
      case "publisher":
        orderClause = isDesc ? desc(books.publisher) : asc(books.publisher);
        break;
      case "copies":
      case "availableCopies":
        orderClause = isDesc ? desc(books.availableCopies) : asc(books.availableCopies);
        break;
      default:
        orderClause = isDesc ? desc(books.title) : asc(books.title);
        break;
    }
  }

  const pageIndex = Math.max(0, query?.pageIndex ?? 0);
  const pageSize = Math.max(1, query?.pageSize ?? 10);
  const offset = pageIndex * pageSize;

  const [countResult] = await db
    .select({ total: count() })
    .from(books)
    .where(whereCondition);

  const totalBookCount = Number(countResult?.total ?? 0);

  const items = await db
    .select()
    .from(books)
    .where(whereCondition)
    .orderBy(orderClause)
    .limit(pageSize)
    .offset(offset);

  return {
    books: items,
    totalBookCount,
  };
}
