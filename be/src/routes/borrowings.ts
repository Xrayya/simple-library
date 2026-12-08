import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { adminGuard, authGuard } from "../middlewares/auth";
import {
  validateJsonRequest,
  validateParamAndJsonRequest,
  validateParamAndQueryRequest,
  validateParamRequest,
  validateQueryRequest,
} from "../middlewares/validation";
import {
  borrowBook,
  cancelBorrowingRequest,
  getAdminBorrowings,
  getUserActiveBorrowings,
  getUserBorrowedBooks,
  renewBorrowing,
  updateBorrowingStatus,
} from "../services/borrowings";
import {
  cancelBorrowingSchema,
  createBorrowingSchema,
  getBorrowingsSchema,
  getUserActiveBorrowingsSchema,
  getUserBorrowedBooksSchema,
  renewBorrowingSchema,
  updateBorrowingStatusSchema,
} from "../validation-schema/borrowing";

export const borrowingRoutes = new Hono()

  .post(
    "/",
    authGuard(),
    ...validateJsonRequest(createBorrowingSchema),
    async (c) => {
      const body = c.req.valid("json");
      const currentUser = c.get("currentUser");
      const targetUserId =
        currentUser.role === 1 ? body.userId || currentUser.id : currentUser.id;
      const result = await borrowBook({ ...body, userId: targetUserId });
      return c.json(result, 201);
    },
  )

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
    authGuard(),
    ...validateParamAndQueryRequest(getUserBorrowedBooksSchema),
    async (c) => {
      const { userId } = c.req.valid("param");
      const currentUser = c.get("currentUser");
      if (currentUser.id !== userId && currentUser.role !== 1) {
        throw new HTTPException(403, {
          message: "Forbidden: Cannot view another user's borrowing history",
        });
      }
      const query = c.req.valid("query");
      const result = await getUserBorrowedBooks(userId, query);
      return c.json(result);
    },
  )

  .get(
    "/active/:userId",
    authGuard(),
    ...validateParamRequest(getUserActiveBorrowingsSchema),
    async (c) => {
      const { userId } = c.req.valid("param");
      const currentUser = c.get("currentUser");
      if (currentUser.id !== userId && currentUser.role !== 1) {
        throw new HTTPException(403, {
          message: "Forbidden: Cannot view another user's active borrowings",
        });
      }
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
  )

  .post(
    "/:borrowingId/cancel",
    authGuard(),
    ...validateParamRequest(cancelBorrowingSchema),
    async (c) => {
      const { borrowingId } = c.req.valid("param");
      const currentUser = c.get("currentUser");
      const result = await cancelBorrowingRequest(
        borrowingId,
        currentUser.id,
        currentUser.role === 1,
      );
      return c.json(result);
    },
  )

  .post(
    "/:borrowingId/renew",
    authGuard(),
    ...validateParamRequest(renewBorrowingSchema),
    async (c) => {
      const { borrowingId } = c.req.valid("param");
      const currentUser = c.get("currentUser");
      const result = await renewBorrowing(
        borrowingId,
        currentUser.id,
        currentUser.role === 1,
      );
      return c.json(result);
    },
  );
