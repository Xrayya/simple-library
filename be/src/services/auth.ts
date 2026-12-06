import { db } from "../db/db";
import { users } from "../db/schema";
import { eq, or } from "drizzle-orm";
import { ConflictError } from "../exceptions/base";
import { hashPassword } from "../lib/password";
import type { RegisterInput } from "../validation-schema/auth";

export async function registerUser(input: RegisterInput) {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(or(eq(users.email, input.email), eq(users.name, input.username)))
    .limit(1);

  if (existing.length > 0) {
    throw new ConflictError("Username or email already in use");
  }

  const hashedPassword = await hashPassword(input.password);

  const [newUser] = await db
    .insert(users)
    .values({
      name: input.username,
      email: input.email,
      password: hashedPassword,
      role: input.role ?? 0,
    })
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
    });

  return newUser;
}
