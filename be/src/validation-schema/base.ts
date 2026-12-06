import { core, ZodObject, type ZodRawShape } from "zod";

export class BaseRequestSchema<
  TJson extends ZodRawShape = ZodRawShape,
  TQuery extends ZodRawShape = ZodRawShape,
  THeader extends ZodRawShape = ZodRawShape,
  TParams extends ZodRawShape = ZodRawShape,
  TCookie extends ZodRawShape = ZodRawShape,
  TForm extends ZodRawShape = ZodRawShape,
> {
  json: ZodObject<TJson, core.$strip>;
  query: ZodObject<TQuery, core.$strip>;
  param: ZodObject<TParams, core.$strip>;
  // INFO: [Just in case / Blueprint] Header, cookie, and form schemas are currently unused by our routes.
  // Preserved as blueprints for full HTTP request validation specifications if needed.
  header: ZodObject<THeader, core.$strip>;
  cookie: ZodObject<TCookie, core.$strip>;
  form: ZodObject<TForm, core.$strip>;

  constructor({
    jsonSchema,
    querySchema,
    headerSchema,
    paramSchema,
    cookieSchema,
    formSchema,
  }: {
    jsonSchema: ZodObject<TJson, core.$strip>;
    querySchema: ZodObject<TQuery, core.$strip>;
    headerSchema: ZodObject<THeader, core.$strip>;
    paramSchema: ZodObject<TParams, core.$strip>;
    cookieSchema: ZodObject<TCookie, core.$strip>;
    formSchema: ZodObject<TForm, core.$strip>;
  }) {
    this.json = jsonSchema;
    this.query = querySchema;
    this.header = headerSchema;
    this.param = paramSchema;
    this.cookie = cookieSchema;
    this.form = formSchema;
  }
}
