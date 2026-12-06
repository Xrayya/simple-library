import { string, z } from "zod";

const envSchema = z.object({
  VITE_AUTH_BASE_URL: z.url(),
  VITE_AUTH_BASE_PATH: string().startsWith("/"),
});

export const env = envSchema.parse(import.meta.env);
