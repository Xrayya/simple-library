import { z } from "zod";

const envSchema = z.object({
  AUTH_SECRET: z.string().min(8),
  AUTH_GOOGLE_ID: z.string().endsWith(".apps.googleusercontent.com"),
  AUTH_GOOGLE_SECRET: z.string(),
  AUTH_REDIRECT_PROXY_URL: z.url().optional(),
  DATABASE_URL: z.url().startsWith("postgresql://"),
  DATABASE_TABLE_PREFIX: z.string().default("simple-library"),
  AUTH_BASE_PATH: z.string().default("/api/auth"),
  CLIENT_URL: z.url().default("http://localhost:3001"),
});

export const env = envSchema.parse(process.env);
