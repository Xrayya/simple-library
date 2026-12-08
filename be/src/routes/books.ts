import { Hono } from "hono";
import { adminGuard } from "../middlewares/auth";
import {
  validateJsonRequest,
  validateParamAndJsonRequest,
  validateParamRequest,
  validateQueryRequest,
} from "../middlewares/validation";
import {
  createBookSchema,
  deleteBookSchema,
  getBookByIdSchema,
  getBooksSchema,
  updateBookSchema,
} from "../validation-schema/book";
import {
  createBook,
  deleteBook,
  getBookById,
  getBooks,
  updateBook,
} from "../services/books";

export const bookRoutes = new Hono()

  .get("/", ...validateQueryRequest(getBooksSchema), async (c) => {
    const query = c.req.valid("query");
    const result = await getBooks(query);
    return c.json(result);
  })

  .post(
    "/",
    adminGuard(),
    ...validateJsonRequest(createBookSchema),
    async (c) => {
      const body = c.req.valid("json");
      const book = await createBook(body);
      return c.json(book, 201);
    },
  )

  .get("/:bookId", ...validateParamRequest(getBookByIdSchema), async (c) => {
    const { bookId } = c.req.valid("param");
    const book = await getBookById(bookId);
    return c.json(book);
  })

  .put(
    "/:bookId",
    adminGuard(),
    ...validateParamAndJsonRequest(updateBookSchema),
    async (c) => {
      const { bookId } = c.req.valid("param");
      const body = c.req.valid("json");
      const book = await updateBook(bookId, body);
      return c.json(book);
    },
  )

  .delete(
    "/:bookId",
    adminGuard(),
    ...validateParamRequest(deleteBookSchema),
    async (c) => {
      const { bookId } = c.req.valid("param");
      await deleteBook(bookId);
      c.status(204);
      return c.body(null);
    },
  );
