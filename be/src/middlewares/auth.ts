import { decode } from "@auth/core/jwt";
import { getAuthUser } from "@hono/auth-js";
import type { Context, MiddlewareHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { env } from "../env";

export type SessionUser = {
  id: string;
  role: number;
  email?: string;
};

declare module "hono" {
  interface ContextVariableMap {
    currentUser: SessionUser;
  }
}

export async function getSessionUser(c: Context): Promise<SessionUser | null> {
  // 1. Check Auth.js session cookie
  const auth = await getAuthUser(c);
  if (auth?.token && auth.token.id) {
    return {
      id: auth.token.id as string,
      role: Number((auth.token as any).role ?? 0),
      email: (auth.token as any).email as string | undefined,
    };
  }
  // INFO: [Just in case / Blueprint] Fallback for database-backed session strategy.
  // Our app currently uses `session: { strategy: "jwt" }`, so auth.token is always populated.
  // Keep as blueprint if switching Auth.js to database sessions.
  if (auth?.session?.user && (auth.session.user as any).id) {
    return {
      id: (auth.session.user as any).id as string,
      role: Number((auth.session.user as any).role ?? 0),
      email: auth.session.user.email ?? undefined,
    };
  }

  // INFO: [Just in case / Blueprint] Optional Bearer token header fallback.
  // The web frontend exclusively uses HTTP-only session cookies.
  // This is preserved as a blueprint for external API consumers, scripts, or curl testing.
  const authHeader = c.req.header("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const rawToken = authHeader.slice(7).trim();
    try {
      const decoded = await decode({
        token: rawToken,
        secret: env.AUTH_SECRET,
        salt: "authjs.session-token",
      });
      if (decoded && decoded.id) {
        return {
          id: decoded.id as string,
          role: Number((decoded as any).role ?? 0),
          email: decoded.email as string | undefined,
        };
      }
    } catch {
      // Invalid token falls through to null
    }
  }

  return null;
}

export function authGuard(): MiddlewareHandler {
  return async (c, next) => {
    const user = await getSessionUser(c);
    if (!user) {
      throw new HTTPException(401, { message: "Authentication required" });
    }
    c.set("currentUser", user);
    await next();
  };
}

export function adminGuard(): MiddlewareHandler {
  return async (c, next) => {
    const user = await getSessionUser(c);
    if (!user) {
      throw new HTTPException(401, { message: "Authentication required" });
    }
    if (user.role !== 1) {
      throw new HTTPException(403, { message: "Admin privileges required" });
    }
    c.set("currentUser", user);
    await next();
  };
}
