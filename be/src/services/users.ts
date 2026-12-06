import { and, eq, inArray } from "drizzle-orm";
import { db } from "../db/db";
import { borrowings, users } from "../db/schema";
import { ConflictError, NotFoundError } from "../exceptions/base";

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
