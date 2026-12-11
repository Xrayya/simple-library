// INFO: [Legacy Sandbox / Blueprint] Preserved sidebar component for optional console expansion.
import { Route as adminBorrowingsRoute } from "#/routes/_auth/dashboard/admin/borrowings.tsx";
import { Route as adminBooksRoute } from "#/routes/_auth/dashboard/admin/books/index.tsx";
import { Route as adminUsersRoute } from "#/routes/_auth/dashboard/admin/users/index.tsx";
import { Route as borrowingRoute } from "#/routes/_auth/dashboard/borrowing.tsx";
import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
import { NavUser } from "@/components/nav-user.tsx";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar.tsx";
import { useNavigate } from "@tanstack/react-router";
import { useSession } from "@hono/auth-js/react";
import { UserRole } from "#/data.ts";
import {
  BookOpen,
  BookUp,
  GalleryVerticalEnd,
  Home,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { MouseEventHandler } from "react";

type NavElement = {
  title: string;
  icon: LucideIcon;
  onClick: MouseEventHandler<HTMLButtonElement>;
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const navigate = useNavigate();
  const { data: session } = useSession();
  const isAdmin =
    (session?.user as { role?: number } | undefined)?.role === UserRole.Admin;

  const navMain: NavElement[] = [
    {
      title: "Dashboard",
      icon: Home,
      onClick: () => {
        navigate({ to: dashboardRoute.to });
      },
    },
    {
      title: "Borrowing",
      icon: BookUp,
      onClick: () => {
        navigate({ to: borrowingRoute.to });
      },
    },
    ...(isAdmin
      ? [
          {
            title: "Admin Books",
            icon: BookOpen,
            onClick: () => {
              navigate({ to: adminBooksRoute.to });
            },
          },
          {
            title: "Admin Borrowings",
            icon: ShieldCheck,
            onClick: () => {
              navigate({ to: adminBorrowingsRoute.to });
            },
          },
          {
            title: "Admin Users",
            icon: Users,
            onClick: () => {
              navigate({ to: adminUsersRoute.to });
            },
          },
        ]
      : []),
  ];

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenuButton
          size="lg"
          className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
        >
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <GalleryVerticalEnd className="size-4" />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">Simple Library</span>
          </div>
        </SidebarMenuButton>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {navMain.map((item, idx) => (
              <SidebarMenuItem key={idx}>
                <SidebarMenuButton tooltip={item.title} onClick={item.onClick}>
                  {item.icon && <item.icon />}
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
