import type { ContentfulStatusCode } from "hono/utils/http-status";

export class BaseError extends Error {
  statusCode: ContentfulStatusCode;

  constructor(name: string, message: string, statusCode: ContentfulStatusCode) {
    super(message);
    this.name = name;
    this.statusCode = statusCode;
  }
}

export class UnknownError extends BaseError {
  constructor(message: string) {
    super("UnknownError", message, 500);
  }
}

export class NotFoundError extends BaseError {
  constructor(message: string = "Resource not found") {
    super("NotFoundError", message, 404);
  }
}

export class ConflictError extends BaseError {
  constructor(message: string = "Resource already exists") {
    super("ConflictError", message, 409);
  }
}

export class ForbiddenError extends BaseError {
  constructor(message: string = "Forbidden") {
    super("ForbiddenError", message, 403);
  }
}

