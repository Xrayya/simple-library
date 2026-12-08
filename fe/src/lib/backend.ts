import { hc } from "hono/client";
import type { AppType } from "#backend/index.ts";
import { env } from "./env.ts";

export const backend = hc<AppType>(env.VITE_AUTH_BASE_URL, {
  init: {
    credentials: "include",
  },
}).api;
