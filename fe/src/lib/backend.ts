import { hc } from "hono/client";
import type app from "#backend/index.ts";

export const backend = hc<typeof app>("http://localhost:3000/");
