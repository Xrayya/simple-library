import { initAuthConfig } from '@hono/auth-js';
import { Hono } from 'hono'
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { env } from './env';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { db } from './db/db';
import { accounts, authenticators, users } from './db/schema';
import Google from '@auth/core/providers/google';
import { authRoute } from './routes/auth';

const app = new Hono()

app.use(
  "*",
  cors({
    origin: "http://localhost:3001",
    credentials: true,
  }),
);

app.use(logger());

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
    ],
    session: { strategy: "jwt" },
    callbacks: {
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

app.route("/auth", authRoute);

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

export default app
