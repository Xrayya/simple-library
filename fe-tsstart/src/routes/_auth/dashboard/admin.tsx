import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useSession } from "@hono/auth-js/react";
import { useEffect } from "react";
import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
import { Route as loginRoute } from "#/routes/login.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { UserRole } from "#/data.ts";

export const Route = createFileRoute("/_auth/dashboard/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const { data: session, status } = useSession();
  const navigate = useNavigate();

  const userRole = (session?.user as { role?: number } | undefined)?.role;
  const isAdmin = userRole === UserRole.Admin;

  useEffect(() => {
    if (status === "unauthenticated") {
      navigate({ to: loginRoute.to, replace: true });
    } else if (status === "authenticated" && !isAdmin) {
      navigate({ to: dashboardRoute.to, replace: true });
    }
  }, [status, isAdmin, navigate]);

  if (status === "loading") {
    return (
      <div className="flex h-64 w-full flex-col items-center justify-center gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-32" />
      </div>
    );
  }

  if (!session || !isAdmin) {
    return null;
  }

  return <Outlet />;
}
