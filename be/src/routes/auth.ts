import { authHandler } from "@hono/auth-js";
import { Hono } from "hono";

export const authRoute = new Hono();

authRoute.use(authHandler());
