import { Skeleton } from "#/components/ui/skeleton.tsx";
import { UserRole } from "#/data.ts";
import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
import { Route as loginRoute } from "#/routes/login.tsx";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/dashboard/admin")({
  beforeLoad: async ({ context }) => {
    if (context.session === null) {
      throw redirect({ to: loginRoute.to, replace: true });
    }

    if (context.session.user.role !== UserRole.Admin) {
      throw redirect({ to: dashboardRoute.to, replace: true });
    }
  },
  pendingComponent: LoadingComponent,
  component: AdminLayout,
});

function LoadingComponent() {
  return (
    <div className="flex h-64 w-full flex-col items-center justify-center gap-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-32" />
    </div>
  );
}

function AdminLayout() {
  return <Outlet />;
}
