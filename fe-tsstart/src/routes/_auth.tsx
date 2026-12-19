import { AppHeader } from "#/components/app-header.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { fetchSession } from "#/lib/serverFns.ts";
import { Route as loginRoute } from "#/routes/login.tsx";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth")({
  beforeLoad: async () => {
    const { session } = await fetchSession();

    if (session === null) {
      throw redirect({ to: loginRoute.to, replace: true });
    }

    return { session };
  },
  pendingComponent: LoadingComponent,
  component: RouteComponent,
});

function LoadingComponent() {
  return (
    <div className="flex h-screen w-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  );
}

function RouteComponent() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
