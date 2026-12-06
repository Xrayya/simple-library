import { z } from "zod";
import { BaseRequestSchema } from "./base";

export const registerSchema = new BaseRequestSchema({
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({}),
  querySchema: z.object({}),
  jsonSchema: z.object({
    username: z
      .string()
      .min(3, "Username must be at least 3 characters")
      .max(50, "Username must not exceed 50 characters")
      .trim(),
    email: z.string().email("Invalid email address").trim().toLowerCase(),
    password: z.string().min(6, "Password must be at least 6 characters"),
    role: z.number().int().min(0).max(1).default(0).optional(),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema.json>;
