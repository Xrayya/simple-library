import { z } from "zod";

const envSchema = z.object({
  AUTH_SECRET: z.string().min(8),
  AUTH_GOOGLE_ID: z.string().endsWith(".apps.googleusercontent.com"),
  AUTH_GOOGLE_SECRET: z.string(),
  AUTH_REDIRECT_PROXY_URL: z.url().optional(),
  DATABASE_URL: z.url().startsWith("postgresql://"),
});

export const env = envSchema.parse(process.env);
