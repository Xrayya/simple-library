import { AppHeader } from "#/components/app-header.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useSession } from "@hono/auth-js/react";
import { useEffect } from "react";
import { Route as loginRoute } from "#/routes/login.tsx";

export const Route = createFileRoute("/_auth")({
  component: RouteComponent,
});

function RouteComponent() {
  const { data: session, status } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (status === "unauthenticated") {
      navigate({ to: loginRoute.to, replace: true });
    }
  }, [status, navigate]);

  if (status === "loading") {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
