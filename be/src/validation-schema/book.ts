import { z } from "zod";
import { BaseRequestSchema } from "./base";

const booleanQueryParam = z
  .union([
    z.boolean(),
    z.enum(["true", "false"]).transform((v) => v === "true"),
  ])
  .optional();

export const getBooksSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({}),
  querySchema: z.object({
    id: z.string().optional(),
    searchString: z.string().optional(),
    title: z.string().min(1).max(500).optional(),
    categoryName: z.string().optional(),
    publisher: z.string().optional(),
    minYear: z.coerce.number().optional(),
    maxYear: z.coerce.number().optional(),
    availableOnly: booleanQueryParam,
    pageIndex: z.coerce.number().min(0).optional(),
    pageSize: z.coerce.number().min(1).optional(),
    sortBy: z.string().optional(),
    sortDesc: booleanQueryParam,
  }),
});

export const createBookSchema = new BaseRequestSchema({
  jsonSchema: z.object({
    title: z.string().min(1, "Title is required"),
    publisher: z.string().min(1, "Publisher is required"),
    year: z.coerce.number().int().min(1000).max(2100),
    edition: z.coerce.number().int().min(1).default(1),
    description: z.string().min(1, "Description is required"),
    categoryName: z.string().min(1, "Category is required"),
    coverUrl: z.string().url().or(z.literal("")).nullable().optional(),
    totalCopies: z.coerce.number().int().min(1).default(1),
  }),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({}),
  querySchema: z.object({}),
});

export const getBookByIdSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({
    bookId: z.string().uuid("Invalid book ID format"),
  }),
  querySchema: z.object({}),
});

export const updateBookSchema = new BaseRequestSchema({
  jsonSchema: z.object({
    title: z.string().min(1).optional(),
    publisher: z.string().min(1).optional(),
    year: z.coerce.number().int().min(1000).max(2100).optional(),
    edition: z.coerce.number().int().min(1).optional(),
    description: z.string().min(1).optional(),
    categoryName: z.string().min(1).optional(),
    coverUrl: z.string().url().or(z.literal("")).nullable().optional(),
    totalCopies: z.coerce.number().int().min(1).optional(),
    availableCopies: z.coerce.number().int().min(0).optional(),
  }),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({
    bookId: z.string().uuid("Invalid book ID format"),
  }),
  querySchema: z.object({}),
});

export const deleteBookSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({
    bookId: z.string().uuid("Invalid book ID format"),
  }),
  querySchema: z.object({}),
});

export type GetBooksQuery = z.infer<typeof getBooksSchema.query>;
export type CreateBookInput = z.infer<typeof createBookSchema.json>;
export type UpdateBookInput = z.infer<typeof updateBookSchema.json>;
