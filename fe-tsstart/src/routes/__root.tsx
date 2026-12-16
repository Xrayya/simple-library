import {
  THEME_STORAGE_KEY,
  ThemeProvider,
} from "#/components/theme-provider.tsx";
import { Toaster } from "#/components/ui/toast.tsx";
import { env } from "#/lib/env.ts";
import { authConfigManager, SessionProvider } from "@hono/auth-js/react";
import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import appCss from "../styles.css?url";

interface MyRouterContext {
  queryClient: QueryClient;
}

authConfigManager.setConfig({
  baseUrl: env.VITE_AUTH_BASE_URL,
  basePath: env.VITE_AUTH_BASE_PATH,
  credentials: "include",
});

// Synchronous script to read localStorage before first paint
const themeScript = `
  (function() {
    try {
      var storageKey = '${THEME_STORAGE_KEY}'; // match your ThemeProvider storageKey
      var theme = localStorage.getItem(storageKey);
      var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (theme === 'dark' || (!theme || theme === 'system') && systemDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {}
  })();
`;

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Simple Library",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeProvider defaultTheme="system">
          <SessionProvider>
            {children}
            <Toaster />
          </SessionProvider>
          <TanStackDevtools
            config={{
              position: "bottom-right",
            }}
            plugins={[
              {
                name: "TanStack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
              TanStackQueryDevtools,
            ]}
          />
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  );
}
