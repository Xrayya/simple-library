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
    pageIndex: z.coerce.number().int().min(0).default(0).optional(),
    pageSize: z.coerce.number().int().min(1).max(1000).default(1).optional(),
    sortBy: z.enum(["name", "email", "role"]).default("name"),
    sortDesc: z
      .string()
      .transform((val) => val === "true").optional(),
  }),
});

export type GetUsersQuery = z.infer<typeof getUsersSchema.query>;

export const updateProfileSchema = new BaseRequestSchema({
  jsonSchema: z.object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must not exceed 100 characters")
      .optional(),
    image: z
      .string()
      .trim()
      .url("Must be a valid URL")
      .or(z.literal(""))
      .optional(),
  }),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({}),
  querySchema: z.object({}),
});

export type UpdateProfileBody = z.infer<typeof updateProfileSchema.json>;
