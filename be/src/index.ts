import { initAuthConfig } from "@hono/auth-js";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { env } from "./env";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "./db/db";
import { accounts, authenticators, users } from "./db/schema";
import Google from "@auth/core/providers/google";
import Credentials from "@auth/core/providers/credentials";
import { eq, or } from "drizzle-orm";
import { verifyPassword } from "./lib/password";
import { authRoute } from "./routes/auth";
import { bookRoutes } from "./routes/books";
import { borrowingRoutes } from "./routes/borrowings";
import { statsRoutes } from "./routes/stats";
import { userRoutes } from "./routes/users";
import { InvalidRequestError } from "./exceptions/validation";
import { HTTPException } from "hono/http-exception";
import { BaseError } from "./exceptions/base";

const app = new Hono()
  .basePath("/api")

  .use(
    "*",
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  )

  .use(logger())

  .onError((err, c) => {
    console.log(err);

    if (err instanceof HTTPException) {
      return c.json(
        { error: { name: err.name, message: err.message } },
        err.status,
      );
    }

    if (err instanceof InvalidRequestError) {
      console.log("traces", err.traces);

      return c.json(
        { error: { name: err.name, message: err.message, traces: err.traces } },
        err.statusCode,
      );
    }

    if (err instanceof BaseError) {
      return c.json(
        { error: { name: err.name, message: err.message } },
        err.statusCode,
      );
    }

    return c.json({ message: "Internal Server Error" }, 500);
  })

  .use(
    "*",
    initAuthConfig((_) => ({
      basePath: env.AUTH_BASE_PATH,
      redirectProxyUrl: env.AUTH_REDIRECT_PROXY_URL,
      adapter: DrizzleAdapter(db, {
        usersTable: users,
        accountsTable: accounts,
        authenticatorsTable: authenticators,
      }),
      secret: env.AUTH_SECRET,
      providers: [
        Google({
          clientId: env.AUTH_GOOGLE_ID,
          clientSecret: env.AUTH_GOOGLE_SECRET,
        }),
        Credentials({
          id: "credentials",
          name: "Credentials",
          credentials: {
            usernameOrEmail: { label: "Username or Email", type: "text" },
            password: { label: "Password", type: "password" },
          },
          authorize: async (credentials) => {
            const cred = credentials as {
              usernameOrEmail?: string;
              password?: string;
            };
            if (!cred.usernameOrEmail || !cred.password) return null;

            const [user] = await db
              .select()
              .from(users)
              .where(
                or(
                  eq(users.email, cred.usernameOrEmail),
                  eq(users.name, cred.usernameOrEmail),
                ),
              )
              .limit(1);

            if (!user || !user.password) return null;

            const isMatch = await verifyPassword(cred.password, user.password);
            if (!isMatch) return null;

            return {
              id: user.id,
              name: user.name,
              email: user.email,
              image: user.image,
              role: user.role,
            };
          },
        }),
      ],
      session: { strategy: "jwt" },
      callbacks: {
        async jwt({ token, user }) {
          if (user) {
            token.id = user.id;
            token.role = (user as any).role ?? 0;
          } else if (token.id && token.role === undefined) {
            const [dbUser] = await db
              .select({ role: users.role })
              .from(users)
              .where(eq(users.id, token.id as string))
              .limit(1);
            token.role = dbUser?.role ?? 0;
          }
          return token;
        },
        session({ session, token }) {
          if (session.user && token.id) {
            session.user.id = token.id as string;
            (session.user as any).role = token.role ?? 0;
          }
          return session;
        },
        redirect({ url, baseUrl }) {
          const clientBase = env.CLIENT_URL;

          if (url.startsWith("/")) {
            return `${clientBase}${url}`;
          }

          try {
            const parsedUrl = new URL(url);
            const parsedClient = new URL(clientBase);

            if (parsedUrl.origin === parsedClient.origin) {
              return url;
            }

            const parsedBase = new URL(baseUrl);
            if (parsedUrl.origin === parsedBase.origin) {
              return `${clientBase}${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
            }
          } catch {
            // If URL parsing fails, fall back to clientBase
          }

          return clientBase;
        },
      },
    })),
  )

  .get("/", (c) => {
    return c.text("Hello Hono!");
  })

  .route("/auth", authRoute)
  .route("/books", bookRoutes)
  .route("/borrowings", borrowingRoutes)
  .route("/users", userRoutes)
  .route("/stats", statsRoutes);

export type AppType = typeof app;
export default app;
