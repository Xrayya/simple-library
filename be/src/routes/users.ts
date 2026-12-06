import { Hono } from "hono";
import { validateParamRequest } from "../middlewares/validation";
import { getUserById } from "../services/users";
import { getUserByIdSchema } from "../validation-schema/user";

export const userRoutes = new Hono().get(
  "/:userId",
  ...validateParamRequest(getUserByIdSchema),
  async (c) => {
    const { userId } = c.req.valid("param");
    const user = await getUserById(userId);
    return c.json(user);
  },
);
