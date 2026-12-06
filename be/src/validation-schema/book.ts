import { z } from "zod";
import { BaseRequestSchema } from "./base";

export const getBooksSchema = new BaseRequestSchema({
  jsonSchema: z.object({}),
  cookieSchema: z.object({}),
  formSchema: z.object({}),
  headerSchema: z.object({}),
  paramSchema: z.object({}),
  querySchema: z.object({
    id: z.uuid().optional(),
    title: z.string().min(1).max(500).optional(),
    // TODO: Continue
  }),
});
