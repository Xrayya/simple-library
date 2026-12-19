import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { env } from "./env";
import type { Session } from "@auth/core/types";

export const fetchSession = createServerFn({ method: "GET" }).handler(
  async () => {
    const req = getRequest();
    const cookie = req?.headers.get("cookie") ?? "";

    const res = await fetch(
      `${env.VITE_AUTH_BASE_URL}${env.VITE_AUTH_BASE_PATH}/session`,
      {
        headers: cookie ? { cookie } : undefined,
        credentials: "include",
      },
    );

    const session = (await res.json()) as
      (Session & { user: { role?: number } }) | null;

    return {
      session,
    };
  },
);
