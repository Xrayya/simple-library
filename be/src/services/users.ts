import { and, asc, count, desc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import { db } from "../db/db";
import { borrowings, users } from "../db/schema";
import { ConflictError, NotFoundError } from "../exceptions/base";
import type { GetUsersQuery } from "../validation-schema/user";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: number;
  avatar: string;
  activeLoansCount: number;
}

export async function getUsers(
  query?: GetUsersQuery,
): Promise<{ users: AdminUserItem[]; totalCount: number }> {
  const pageIndex = query?.pageIndex ?? 0;
  const pageSize = query?.pageSize ?? 10;
  const sortBy = query?.sortBy ?? "name";
  const sortDesc = query?.sortDesc ?? false;

  const conditions: SQL[] = [];

  if (query?.searchString) {
    const term = `%${query.searchString.trim()}%`;
    conditions.push(or(ilike(users.name, term), ilike(users.email, term))!);
  }

  if (query?.role !== undefined) {
    conditions.push(eq(users.role, query.role));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Sorting
  const sortColumn =
    sortBy === "email"
      ? users.email
      : sortBy === "role"
        ? users.role
        : users.name;
  const orderClause = sortDesc ? desc(sortColumn) : asc(sortColumn);

  const [{ value: totalCount }] = await db
    .select({ value: count() })
    .from(users)
    .where(whereClause);

  const userRows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      image: users.image,
    })
    .from(users)
    .where(whereClause)
    .orderBy(orderClause)
    .limit(pageSize)
    .offset(pageIndex * pageSize);

  const userIds = userRows.map((u) => u.id);
  const activeCountMap = new Map<string, number>();

  if (userIds.length > 0) {
    const loanCounts = await db
      .select({
        userId: borrowings.userId,
        count: count(),
      })
      .from(borrowings)
      .where(
        and(
          inArray(borrowings.userId, userIds),
          inArray(borrowings.status, [0, 1, 2, 4]),
        ),
      )
      .groupBy(borrowings.userId);

    for (const c of loanCounts) {
      activeCountMap.set(c.userId, Number(c.count));
    }
  }

  const usersWithCounts: AdminUserItem[] = userRows.map((u) => ({
    id: u.id,
    name: u.name || "Unknown User",
    email: u.email || "",
    role: u.role,
    avatar: u.image || "",
    activeLoansCount: activeCountMap.get(u.id) ?? 0,
  }));

  return {
    users: usersWithCounts,
    totalCount: Number(totalCount),
  };
}

export async function getUserById(userId: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) {
    throw new NotFoundError("User not found");
  }

  return {
    id: user.id,
    name: user.name || "Unknown User",
    email: user.email || "",
    role: user.role,
    avatar: user.image || "",
  };
}

export async function deleteUser(userId: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) {
    throw new NotFoundError("User not found");
  }

  // Active statuses: 0 (Requested), 1 (ReadyToPickUp), 2 (Borrowed), 4 (Overdue)
  const [activeLoan] = await db
    .select()
    .from(borrowings)
    .where(
      and(
        eq(borrowings.userId, userId),
        inArray(borrowings.status, [0, 1, 2, 4]),
      ),
    )
    .limit(1);

  if (activeLoan) {
    throw new ConflictError(
      "Cannot delete user with active borrowings. Please return or resolve all loans first.",
    );
  }

  await db.delete(users).where(eq(users.id, userId));
  return { success: true };
}
