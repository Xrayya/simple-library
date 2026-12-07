import { Hono } from "hono";
import { adminGuard, authGuard } from "../middlewares/auth";
import {
  validateJsonRequest,
  validateParamRequest,
  validateQueryRequest,
} from "../middlewares/validation";
import {
  deleteUser,
  getUserById,
  getUserProfile,
  getUsers,
  updateUserProfile,
} from "../services/users";
import {
  deleteUserSchema,
  getUserByIdSchema,
  getUsersSchema,
  updateProfileSchema,
} from "../validation-schema/user";

export const userRoutes = new Hono()
  .get(
    "/me",
    authGuard(),
    async (c) => {
      const user = c.get("currentUser");
      const profile = await getUserProfile(user.id);
      return c.json(profile);
    },
  )
  .patch(
    "/me",
    authGuard(),
    ...validateJsonRequest(updateProfileSchema),
    async (c) => {
      const user = c.get("currentUser");
      const body = c.req.valid("json");
      const updated = await updateUserProfile(user.id, body);
      return c.json(updated);
    },
  )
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
