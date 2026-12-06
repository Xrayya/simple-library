import { z } from "zod";
import { BaseRequestSchema } from "./base";

const booleanQueryParam = z
  .union([
    z.boolean(),
    z.enum(["true", "false"]).transform((v) => v === "true"),
  ])
  .optional();

export const createBorrowingSchema = new BaseRequestSchema({
  jsonSchema: z.object({
    bookId: z.string().uuid("Invalid book ID format"),
    userId: z.string().uuid("Invalid user ID format"),
  }),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({}),
  querySchema: z.object({}),
});

export const getBorrowingsSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({}),
  querySchema: z.object({
    userId: z.string().optional(),
    bookId: z.string().optional(),
    searchString: z.string().optional(),
    status: z.coerce.number().int().min(0).max(5).optional(),
    pageIndex: z.coerce.number().min(0).optional(),
    pageSize: z.coerce.number().min(1).optional(),
    sortBy: z.string().optional(),
    sortDesc: booleanQueryParam,
  }),
});

export const updateBorrowingStatusSchema = new BaseRequestSchema({
  jsonSchema: z.object({
    status: z.coerce.number().int().min(0).max(5),
  }),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({
    borrowingId: z.string().uuid("Invalid borrowing ID format"),
  }),
  querySchema: z.object({}),
});

export const getUserActiveBorrowingsSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({
    userId: z.string().uuid("Invalid user ID format"),
  }),
  querySchema: z.object({}),
});

export const getUserBorrowedBooksSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({
    userId: z.string().uuid("Invalid user ID format"),
  }),
  querySchema: z.object({
    searchString: z.string().optional(),
    pageIndex: z.coerce.number().min(0).optional(),
    pageSize: z.coerce.number().min(1).optional(),
    sortBy: z.string().optional(),
    sortDesc: booleanQueryParam,
  }),
});

export const cancelBorrowingSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({
    borrowingId: z.string().uuid("Invalid borrowing ID format"),
  }),
  querySchema: z.object({}),
});

export const renewBorrowingSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({
    borrowingId: z.string().uuid("Invalid borrowing ID format"),
  }),
  querySchema: z.object({}),
});

