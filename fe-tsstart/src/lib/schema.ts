import { z } from "zod";

const booleanQueryParam = z
  .union([
    z.boolean(),
    z.enum(["true", "false"]).transform((v) => v === "true"),
  ])
  .optional();

export const bookSearchSchema = z.object({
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
});
