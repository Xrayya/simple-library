import { hc } from "hono/client";
import type { AppType } from "#backend/index.ts";
import { env } from "./env.ts";

const apiUrl = `${env.VITE_AUTH_BASE_URL.replace(/\/+$/, "")}/api`;

export const backend = hc<AppType>(apiUrl, {
  init: {
    credentials: "include",
  },
});
