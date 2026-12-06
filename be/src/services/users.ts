import { eq } from "drizzle-orm";
import { db } from "../db/db";
import { users } from "../db/schema";
import { NotFoundError } from "../exceptions/base";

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
