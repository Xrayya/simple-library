import ReactDOM from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import { authConfigManager } from "@hono/auth-js/react";
import { env } from "./lib/env";

authConfigManager.setConfig({
  baseUrl: env.VITE_AUTH_BASE_URL,
  basePath: env.VITE_AUTH_BASE_PATH,
  credentials: "include",
});

const router = getRouter();

const rootElement = document.getElementById("app")!;

if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<RouterProvider router={router} />);
}
