import { Hono } from "hono";
import { validateJsonRequest } from "../middlewares/validation";
import { getBooksSchema } from "../validation-schema/book";
import { getBooks } from "../services/books";

export const bookRoutes = new Hono().get(
  "/",
  ...validateJsonRequest(getBooksSchema),
  (c) => {
    const query = c.req.valid("query");

    getBooks();
    return c.json({ message: "hello" });
  },
);
