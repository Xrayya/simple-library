import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  ilike,
  inArray,
  lte,
  or,
  type SQL,
} from "drizzle-orm";
import { db } from "../db/db";
import { books, borrowings, type BookEntity } from "../db/schema";
import { ConflictError, NotFoundError } from "../exceptions/base";
import {
  createBookSchema,
  type CreateBookInput,
  type GetBooksQuery,
  type UpdateBookInput,
} from "../validation-schema/book";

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

export async function getBookById(id: string): Promise<BookEntity> {
  const [book] = await db.select().from(books).where(eq(books.id, id)).limit(1);
  if (!book) {
    throw new NotFoundError(`Book with ID '${id}' not found`);
  }
  return book;
}

export async function createBook(input: CreateBookInput): Promise<BookEntity> {
  const data = createBookSchema.json.parse(input);
  const [created] = await db
    .insert(books)
    .values({
      title: data.title,
      publisher: data.publisher,
      year: data.year,
      edition: data.edition,
      description: data.description,
      categoryName: data.categoryName,
      coverUrl: data.coverUrl || null,
      totalCopies: data.totalCopies,
      availableCopies: data.totalCopies,
    })
    .returning();

  return created;
}

export async function updateBook(
  id: string,
  input: UpdateBookInput,
): Promise<BookEntity> {
  const existing = await getBookById(id);

  const loanedCopies = existing.totalCopies - existing.availableCopies;
  if (input.totalCopies !== undefined && input.totalCopies < loanedCopies) {
    throw new ConflictError(
      `Cannot reduce total copies to ${input.totalCopies} because ${loanedCopies} copies are currently loaned out`,
    );
  }

  const targetTotal = input.totalCopies ?? existing.totalCopies;
  let newAvailable = input.availableCopies;
  if (input.totalCopies !== undefined && input.availableCopies === undefined) {
    newAvailable = Math.max(0, input.totalCopies - loanedCopies);
  } else if (newAvailable !== undefined) {
    newAvailable = Math.min(newAvailable, targetTotal);
    newAvailable = Math.max(0, newAvailable);
  }

  const [updated] = await db
    .update(books)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.publisher !== undefined ? { publisher: input.publisher } : {}),
      ...(input.year !== undefined ? { year: input.year } : {}),
      ...(input.edition !== undefined ? { edition: input.edition } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.categoryName !== undefined
        ? { categoryName: input.categoryName }
        : {}),
      ...(input.coverUrl !== undefined
        ? { coverUrl: input.coverUrl || null }
        : {}),
      ...(input.totalCopies !== undefined
        ? { totalCopies: input.totalCopies }
        : {}),
      ...(newAvailable !== undefined
        ? { availableCopies: newAvailable }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(books.id, id))
    .returning();

  return updated;
}

export async function deleteBook(id: string): Promise<{ success: true }> {
  await getBookById(id);

  const [activeBorrowing] = await db
    .select({ id: borrowings.id })
    .from(borrowings)
    .where(
      and(
        eq(borrowings.bookId, id),
        inArray(borrowings.status, [0, 1, 2, 4]),
      ),
    )
    .limit(1);

  if (activeBorrowing) {
    throw new ConflictError(
      "Cannot delete book while active loans or requests exist",
    );
  }

  await db.delete(books).where(eq(books.id, id));
  return { success: true };
}
