import { z } from "zod";
import { BaseRequestSchema } from "./base";

export const getUserByIdSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({
    userId: z.string().uuid("Invalid user ID format"),
  }),
  querySchema: z.object({}),
});

export const deleteUserSchema = getUserByIdSchema;

export const getUsersSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({}),
  querySchema: z.object({
    searchString: z.string().optional(),
    role: z.coerce.number().int().min(0).max(1).optional(),
    pageIndex: z.coerce.number().int().min(0).default(0),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
    sortBy: z.enum(["name", "email", "role"]).default("name"),
    sortDesc: z
      .string()
      .optional()
      .transform((val) => val === "true"),
  }),
});

export type GetUsersQuery = z.infer<typeof getUsersSchema.query>;
