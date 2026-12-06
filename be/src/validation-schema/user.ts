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
