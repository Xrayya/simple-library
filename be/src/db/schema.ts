import { sql } from "drizzle-orm";
import {
  boolean,
  timestamp,
  pgTable,
  text,
  primaryKey,
  integer,
  uuid,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "@auth/core/adapters";
import { env } from "../env";

const USER_TABLE_NAME = `${env.DATABASE_TABLE_PREFIX}-users`;
const ACCOUNT_TABLE_NAME = `${env.DATABASE_TABLE_PREFIX}-accounts`;
const AUTHENTICATOR_TABLE_NAME = `${env.DATABASE_TABLE_PREFIX}-authenticators`;
const BOOK_TABLE_NAME = `${env.DATABASE_TABLE_PREFIX}-books`;
const BORROWING_TABLE_NAME = `${env.DATABASE_TABLE_PREFIX}-borrowings`;

export const users = pgTable(USER_TABLE_NAME, {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  password: text("password"),
  role: integer("role").notNull().default(0),
});

export const accounts = pgTable(
  ACCOUNT_TABLE_NAME,
  {
    userId: uuid("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    {
      compoundKey: primaryKey({
        columns: [account.provider, account.providerAccountId],
      }),
    },
  ],
);

export const authenticators = pgTable(
  AUTHENTICATOR_TABLE_NAME,
  {
    credentialID: text("credentialID").notNull().unique(),
    userId: uuid("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerAccountId: text("providerAccountId").notNull(),
    credentialPublicKey: text("credentialPublicKey").notNull(),
    counter: integer("counter").notNull(),
    credentialDeviceType: text("credentialDeviceType").notNull(),
    credentialBackedUp: boolean("credentialBackedUp").notNull(),
    transports: text("transports"),
  },
  (authenticator) => [
    {
      compositePK: primaryKey({
        columns: [authenticator.userId, authenticator.credentialID],
      }),
    },
  ],
);

export const books = pgTable(BOOK_TABLE_NAME, {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  publisher: text("publisher").notNull(),
  year: integer("year").notNull(),
  edition: integer("edition").notNull().default(1),
  description: text("description").notNull(),
  categoryName: text("categoryName").notNull(),
  coverUrl: text("coverUrl"),
  totalCopies: integer("totalCopies").notNull().default(1),
  availableCopies: integer("availableCopies").notNull().default(1),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).defaultNow().notNull(),
});

export type BookEntity = typeof books.$inferSelect;
export type NewBookEntity = typeof books.$inferInsert;

export const borrowings = pgTable(
  BORROWING_TABLE_NAME,
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bookId: uuid("bookId")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    status: integer("status").notNull().default(0),
    requestDate: timestamp("requestDate", { mode: "date" })
      .defaultNow()
      .notNull(),
    borrowedDate: timestamp("borrowedDate", { mode: "date" }),
    dueDate: timestamp("dueDate", { mode: "date" }),
    returnedDate: timestamp("returnedDate", { mode: "date" }),
    renewalCount: integer("renewalCount").notNull().default(0),
    createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("unique_active_user_book_borrowing")
      .on(table.userId, table.bookId)
      .where(sql`status IN (0, 1, 2, 4)`),
  ],
);

export type BorrowingEntity = typeof borrowings.$inferSelect;
export type NewBorrowingEntity = typeof borrowings.$inferInsert;

