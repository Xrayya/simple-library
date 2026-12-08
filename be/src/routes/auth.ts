import { authHandler } from "@hono/auth-js";
import { Hono } from "hono";
import { validateJsonRequest } from "../middlewares/validation";
import { registerSchema } from "../validation-schema/auth";
import { registerUser } from "../services/auth";

export const authRoute = new Hono()

  .post("/register", ...validateJsonRequest(registerSchema), async (c) => {
    const input = c.req.valid("json");
    const user = await registerUser(input);
    return c.json(
      {
        message: "User registered successfully",
        user,
      },
      201,
    );
  })

  .use(authHandler());
