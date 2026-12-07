import { Route as adminBooksRoute } from "#/routes/_auth/dashboard/admin/books/index.tsx";
import { Route as adminBorrowingsRoute } from "#/routes/_auth/dashboard/admin/borrowings.tsx";
import { Route as adminUsersRoute } from "#/routes/_auth/dashboard/admin/users/index.tsx";
import { Route as borrowingRoute } from "#/routes/_auth/dashboard/borrowing.tsx";
import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
import { Route as homeRoute } from "#/routes/index.tsx";
import { Route as loginRoute } from "#/routes/login.tsx";
import { Route as profileRoute } from "#/routes/_auth/dashboard/profile.tsx";
import { Route as analyticsRoute } from "#/routes/_auth/dashboard/analytics.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "#/components/theme-toggle.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { UserRole } from "#/data.ts";
import { signOut, useSession } from "@hono/auth-js/react";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  ChevronDown,
  Compass,
  Layers,
  Library,
  LogOut,
  Menu,
  ShieldCheck,
  TrendingUp,
  User,
  Users,
} from "lucide-react";

export function AppHeader() {
  const { data: session } = useSession();
  const user = session?.user;
  const isAdmin =
    (user as { role?: number } | undefined)?.role === UserRole.Admin;

  const displayName = user?.name || user?.email?.split("@")[0] || "Patron";
  const displayEmail = user?.email || "";
  const displayImage = user?.image || undefined;
  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : (user?.email?.[0]?.toUpperCase() ?? "P");

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Identity */}
        <div className="flex items-center gap-6">
          <Link
            to={dashboardRoute.to}
            className="flex items-center gap-2.5 font-semibold tracking-tight transition-opacity hover:opacity-85"
          >
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Library className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold leading-tight">
                Simple Library
              </span>
              <span className="text-[10px] text-muted-foreground leading-tight">
                Patron Portal
              </span>
            </div>
          </Link>

          {/* Center Navigation Links (Desktop) */}
          <nav className="hidden items-center gap-1 md:flex">
            <Link
              to={dashboardRoute.to}
              activeOptions={{ exact: true }}
              activeProps={{
                className: "bg-muted text-foreground font-semibold shadow-2xs",
              }}
              inactiveProps={{
                className:
                  "text-muted-foreground hover:text-foreground hover:bg-muted/50",
              }}
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
            >
              <Compass className="size-4" />
              Catalog
            </Link>

            <Link
              to={borrowingRoute.to}
              activeProps={{
                className: "bg-muted text-foreground font-semibold shadow-2xs",
              }}
              inactiveProps={{
                className:
                  "text-muted-foreground hover:text-foreground hover:bg-muted/50",
              }}
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
            >
              <BookOpen className="size-4" />
              My Loans
            </Link>

            <Link
              to={analyticsRoute.to}
              activeProps={{
                className: "bg-muted text-foreground font-semibold shadow-2xs",
              }}
              inactiveProps={{
                className:
                  "text-muted-foreground hover:text-foreground hover:bg-muted/50",
              }}
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
            >
              <TrendingUp className="size-4" />
              Analytics
            </Link>

            {isAdmin && (
              <>
                <Separator orientation="vertical" className="mx-2 h-4" />
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                  Staff Desk
                </span>
                <Link
                  to={adminBorrowingsRoute.to}
                  activeProps={{
                    className:
                      "bg-muted text-foreground font-semibold shadow-2xs",
                  }}
                  inactiveProps={{
                    className:
                      "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  }}
                  className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
                >
                  <ShieldCheck className="size-4 text-primary" />
                  Circulation
                </Link>
                <Link
                  to={adminBooksRoute.to}
                  activeProps={{
                    className:
                      "bg-muted text-foreground font-semibold shadow-2xs",
                  }}
                  inactiveProps={{
                    className:
                      "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  }}
                  className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
                >
                  <Layers className="size-4" />
                  Inventory
                </Link>
                <Link
                  to={adminUsersRoute.to}
                  activeProps={{
                    className:
                      "bg-muted text-foreground font-semibold shadow-2xs",
                  }}
                  inactiveProps={{
                    className:
                      "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                  }}
                  className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
                >
                  <Users className="size-4" />
                  Patrons
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Right: Role Indicator, Profile Dropdown & Mobile Menu */}
        <div className="flex items-center gap-3">
          {isAdmin ? (
            <Badge
              variant="default"
              className="hidden gap-1 text-[11px] font-medium sm:inline-flex"
            >
              <ShieldCheck className="size-3" />
              Librarian
            </Badge>
          ) : (
            <Badge
              variant="secondary"
              className="hidden text-[11px] font-medium sm:inline-flex"
            >
              Patron
            </Badge>
          )}

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full p-0.5 outline-none ring-offset-background transition-colors hover:ring-2 hover:ring-ring focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Avatar className="size-8">
                    {displayImage ? (
                      <AvatarImage src={displayImage} alt={displayName} />
                    ) : null}
                    <AvatarFallback className="text-xs font-medium">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
                </button>
              }
            />
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {displayName}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {displayEmail}
                    </p>
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                render={
                  <Link
                    to={profileRoute.to}
                    className="flex w-full items-center"
                  >
                    <User className="mr-2 size-4" />
                    <span>Profile & Account</span>
                  </Link>
                }
              />
              <DropdownMenuItem
                render={
                  <Link
                    to={analyticsRoute.to}
                    className="flex w-full items-center"
                  >
                    <TrendingUp className="mr-2 size-4" />
                    <span>
                      {isAdmin ? "Library Analytics" : "Reading Insights"}
                    </span>
                  </Link>
                }
              />
              <DropdownMenuItem
                className="cursor-pointer"
                onClick={() => {
                  window.location.href = homeRoute.to;
                }}
              >
                <Library className="mr-2 size-4" />
                <span>Public Landing Page</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                onClick={() => signOut({ callbackUrl: loginRoute.to })}
              >
                <LogOut className="mr-2 size-4" />
                <span>Sign Out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Mobile Drawer Trigger (Sheet) */}
          <Sheet>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9 md:hidden"
                >
                  <Menu className="size-5" />
                  <span className="sr-only">Toggle navigation menu</span>
                </Button>
              }
            />
            <SheetContent side="left" className="w-72 p-6">
              <SheetHeader className="text-left">
                <SheetTitle className="flex items-center gap-2">
                  <Library className="size-5 text-primary" />
                  <span>Simple Library</span>
                </SheetTitle>
                <SheetDescription className="text-xs">
                  Logged in as {displayName} ({isAdmin ? "Librarian" : "Patron"}
                  )
                </SheetDescription>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-2">
                <SheetClose
                  render={
                    <Link
                      to={dashboardRoute.to}
                      activeOptions={{ exact: true }}
                      activeProps={{
                        className:
                          "bg-muted text-foreground font-semibold shadow-2xs",
                      }}
                      inactiveProps={{
                        className: "text-muted-foreground hover:bg-muted",
                      }}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors"
                    >
                      <Compass className="size-4" />
                      Catalog
                    </Link>
                  }
                />
                <SheetClose
                  render={
                    <Link
                      to={borrowingRoute.to}
                      activeProps={{
                        className:
                          "bg-muted text-foreground font-semibold shadow-2xs",
                      }}
                      inactiveProps={{
                        className: "text-muted-foreground hover:bg-muted",
                      }}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors"
                    >
                      <BookOpen className="size-4" />
                      My Loans
                    </Link>
                  }
                />
                <SheetClose
                  render={
                    <Link
                      to={analyticsRoute.to}
                      activeProps={{
                        className:
                          "bg-muted text-foreground font-semibold shadow-2xs",
                      }}
                      inactiveProps={{
                        className: "text-muted-foreground hover:bg-muted",
                      }}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors"
                    >
                      <TrendingUp className="size-4" />
                      Analytics
                    </Link>
                  }
                />

                {isAdmin && (
                  <>
                    <Separator className="my-2" />
                    <span className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Staff Desk
                    </span>
                    <SheetClose
                      render={
                        <Link
                          to={adminBorrowingsRoute.to}
                          activeProps={{
                            className:
                              "bg-muted text-foreground font-semibold shadow-2xs",
                          }}
                          inactiveProps={{
                            className: "text-muted-foreground hover:bg-muted",
                          }}
                          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors"
                        >
                          <ShieldCheck className="size-4 text-primary" />
                          Circulation Desk
                        </Link>
                      }
                    />
                    <SheetClose
                      render={
                        <Link
                          to={adminBooksRoute.to}
                          activeProps={{
                            className:
                              "bg-muted text-foreground font-semibold shadow-2xs",
                          }}
                          inactiveProps={{
                            className: "text-muted-foreground hover:bg-muted",
                          }}
                          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors"
                        >
                          <Layers className="size-4" />
                          Book Inventory
                        </Link>
                      }
                    />
                    <SheetClose
                      render={
                        <Link
                          to={adminUsersRoute.to}
                          activeProps={{
                            className:
                              "bg-muted text-foreground font-semibold shadow-2xs",
                          }}
                          inactiveProps={{
                            className: "text-muted-foreground hover:bg-muted",
                          }}
                          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors"
                        >
                          <Users className="size-4" />
                          Patron Directory
                        </Link>
                      }
                    />
                  </>
                )}

                <Separator className="my-2" />
                <SheetClose
                  render={
                    <Link
                      to={profileRoute.to}
                      activeProps={{
                        className:
                          "bg-muted text-foreground font-semibold shadow-2xs",
                      }}
                      inactiveProps={{
                        className: "text-muted-foreground hover:bg-muted",
                      }}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors"
                    >
                      <User className="size-4" />
                      Profile & Account
                    </Link>
                  }
                />
                <div className="flex items-center justify-between px-3 py-1.5 text-sm font-medium text-muted-foreground">
                  <span>Theme</span>
                  <ThemeToggle />
                </div>
                <SheetClose
                  render={
                    <Button
                      variant="ghost"
                      className="justify-start gap-2.5 px-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => signOut({ callbackUrl: loginRoute.to })}
                    >
                      <LogOut className="size-4" />
                      Sign Out
                    </Button>
                  }
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
