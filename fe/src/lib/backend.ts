import { hcWithType } from "#backend/client.ts";
import { env } from "./env.ts";

export const backend = hcWithType(env.VITE_AUTH_BASE_URL, {
  init: {
    credentials: "include",
  },
}).api;

