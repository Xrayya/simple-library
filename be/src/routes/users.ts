import { Hono } from "hono";
import { adminGuard } from "../middlewares/auth";
import { validateParamRequest } from "../middlewares/validation";
import { getUserById } from "../services/users";
import { getUserByIdSchema } from "../validation-schema/user";

export const userRoutes = new Hono().get(
  "/:userId",
  adminGuard(),
  ...validateParamRequest(getUserByIdSchema),
  async (c) => {
    const { userId } = c.req.valid("param");
    const user = await getUserById(userId);
    return c.json(user);
  },
);
