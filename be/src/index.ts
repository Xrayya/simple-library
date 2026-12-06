import { initAuthConfig } from '@hono/auth-js';
import { Hono } from 'hono'
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { env } from './env';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { db } from './db/db';
import { accounts, authenticators, users } from './db/schema';
import Google from '@auth/core/providers/google';
import Credentials from '@auth/core/providers/credentials';
import { eq, or } from 'drizzle-orm';
import { verifyPassword } from './lib/password';
import { authRoute } from './routes/auth';
import { bookRoutes } from './routes/books';
import { InvalidRequestError } from './exceptions/validation';
import { HTTPException } from 'hono/http-exception';
import { BaseError } from './exceptions/base';

const app = new Hono()

app.use(
  "*",
  cors({
    origin: "http://localhost:3001",
    credentials: true,
  }),
);

app.use(logger());

app.onError((err, c) => {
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
});

app.use(
  "*",
  initAuthConfig((_) => ({
    basePath: "/auth",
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

          const isMatch = await verifyPassword(
            cred.password,
            user.password,
          );
          if (!isMatch) return null;

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
          };
        },
      }),
    ],
    session: { strategy: "jwt" },
    callbacks: {
      jwt({ token, user }) {
        if (user) {
          token.id = user.id;
        }
        return token;
      },
      session({ session, token }) {
        if (session.user && token.id) {
          session.user.id = token.id as string;
        }
        return session;
      },
      redirect({ url, baseUrl }) {
        // TODO: Fix this later
        if (url.startsWith("http://localhost:3001")) return url;
        if (url.startsWith("/")) return `${baseUrl}${url}`;
        if (new URL(url).origin === baseUrl) return url;
        return baseUrl;
      },
    },
  })),
);

const routes = app
  .route("/auth", authRoute)
  .route("/books", bookRoutes)
  .get('/', (c) => {
    return c.text('Hello Hono!')
  });

export type AppType = typeof routes;
export default app

