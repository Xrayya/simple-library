import { Hono } from "hono";
import { adminGuard } from "../middlewares/auth";
import {
  validateJsonRequest,
  validateParamAndJsonRequest,
  validateParamAndQueryRequest,
  validateParamRequest,
  validateQueryRequest,
} from "../middlewares/validation";
import {
  borrowBook,
  getAdminBorrowings,
  getUserActiveBorrowings,
  getUserBorrowedBooks,
  updateBorrowingStatus,
} from "../services/borrowings";
import {
  createBorrowingSchema,
  getBorrowingsSchema,
  getUserActiveBorrowingsSchema,
  getUserBorrowedBooksSchema,
  updateBorrowingStatusSchema,
} from "../validation-schema/borrowing";

export const borrowingRoutes = new Hono()
  .post("/", ...validateJsonRequest(createBorrowingSchema), async (c) => {
    const body = c.req.valid("json");
    const result = await borrowBook(body);
    return c.json(result, 201);
  })
  .get(
    "/",
    adminGuard(),
    ...validateQueryRequest(getBorrowingsSchema),
    async (c) => {
      const query = c.req.valid("query");
      const result = await getAdminBorrowings(query);
      return c.json(result);
    },
  )
  .get(
    "/my/:userId",
    ...validateParamAndQueryRequest(getUserBorrowedBooksSchema),
    async (c) => {
      const { userId } = c.req.valid("param");
      const query = c.req.valid("query");
      const result = await getUserBorrowedBooks(userId, query);
      return c.json(result);
    },
  )
  .get(
    "/active/:userId",
    ...validateParamRequest(getUserActiveBorrowingsSchema),
    async (c) => {
      const { userId } = c.req.valid("param");
      const result = await getUserActiveBorrowings(userId);
      return c.json(result);
    },
  )
  .patch(
    "/:borrowingId/status",
    adminGuard(),
    ...validateParamAndJsonRequest(updateBorrowingStatusSchema),
    async (c) => {
      const { borrowingId } = c.req.valid("param");
      const { status } = c.req.valid("json");
      const result = await updateBorrowingStatus(borrowingId, status);
      return c.json(result);
    },
  );
