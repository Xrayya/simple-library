import { Hono } from "hono";
import { adminGuard } from "../middlewares/auth";
import { validateParamRequest } from "../middlewares/validation";
import { deleteUser, getUserById } from "../services/users";
import { deleteUserSchema, getUserByIdSchema } from "../validation-schema/user";

export const userRoutes = new Hono()
  .get(
    "/:userId",
    adminGuard(),
    ...validateParamRequest(getUserByIdSchema),
    async (c) => {
      const { userId } = c.req.valid("param");
      const user = await getUserById(userId);
      return c.json(user);
    },
  )
  .delete(
    "/:userId",
    adminGuard(),
    ...validateParamRequest(deleteUserSchema),
    async (c) => {
      const { userId } = c.req.valid("param");
      const result = await deleteUser(userId);
      return c.json(result);
    },
  );
