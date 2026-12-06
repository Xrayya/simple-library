import { Hono } from "hono";
import { validateQueryRequest } from "../middlewares/validation";
import { getBooksSchema } from "../validation-schema/book";
import { getBooks } from "../services/books";

export const bookRoutes = new Hono().get(
  "/",
  ...validateQueryRequest(getBooksSchema),
  async (c) => {
    const query = c.req.valid("query");
    const result = await getBooks(query);
    return c.json(result);
  },
);
