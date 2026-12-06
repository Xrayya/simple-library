import { Hono } from "hono";
import { adminGuard } from "../middlewares/auth";
import { validateParamRequest, validateQueryRequest } from "../middlewares/validation";
import { deleteUser, getUserById, getUsers } from "../services/users";
import {
  deleteUserSchema,
  getUserByIdSchema,
  getUsersSchema,
} from "../validation-schema/user";

export const userRoutes = new Hono()
  .get(
    "/",
    adminGuard(),
    ...validateQueryRequest(getUsersSchema),
    async (c) => {
      const query = c.req.valid("query");
      const result = await getUsers(query);
      return c.json(result);
    },
  )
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
