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

export type GetBooksQuery = z.infer<typeof getBooksSchema.query>;
