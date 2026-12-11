import { createFileRoute, Link } from "@tanstack/react-router";
import { signOut, useSession } from "@hono/auth-js/react";
import { Route as loginRoute } from "#/routes/login.tsx";
import { Route as registerRoute } from "#/routes/register.tsx";
import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
import { Button } from "#/components/ui/button.tsx";
import { Badge } from "#/components/ui/badge.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#/components/ui/card.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { ThemeToggle } from "#/components/theme-toggle.tsx";
import { UserRole } from "#/data.ts";
import {
  ArrowRight,
  BookOpen,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Library,
  RotateCw,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: LandingPageComponent,
});

function LandingPageComponent() {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated" && Boolean(session);
  const isLoading = status === "loading";
  const isAdmin =
    (session?.user as { role?: number } | undefined)?.role === UserRole.Admin;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link
            to={Route.to}
            className="flex items-center gap-2.5 font-semibold tracking-tight transition-opacity hover:opacity-80"
          >
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Library className="size-5" />
            </div>
            <span className="text-base font-bold">Simple Library</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a
              href="#about"
              className="transition-colors hover:text-foreground"
            >
              About
            </a>
            <a
              href="#features"
              className="transition-colors hover:text-foreground"
            >
              Services
            </a>
            <a
              href="#policy"
              className="transition-colors hover:text-foreground"
            >
              Circulation Rules
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isLoading ? (
              <Skeleton className="h-9 w-28 rounded-md" />
            ) : isAuthenticated ? (
              <Link to={dashboardRoute.to}>
                <Button size="sm" className="gap-2 shadow-xs">
                  Open Dashboard
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <Link to={loginRoute.to}>
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to={registerRoute.to}>
                  <Button size="sm" className="shadow-xs">
                    Get Started
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section
          id="about"
          className="relative overflow-hidden border-b bg-linear-to-b from-muted/40 via-background to-background py-20 md:py-28"
        >
          <div className="mx-auto flex max-w-4xl flex-col items-center px-6 text-center">
            <Badge
              variant="secondary"
              className="mb-6 gap-1.5 px-3 py-1 text-xs font-medium"
            >
              <Sparkles className="size-3.5 text-primary" />A Modern Public
              Library & Patron Portal
            </Badge>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
              Where Curiosity Meets Knowledge
            </h1>

            <p className="mt-6 max-w-2xl text-base text-muted-foreground sm:text-lg">
              Welcome to <strong>Simple Library</strong> — your community
              reading sanctuary. Discover physical titles across technology,
              literature, and science, manage your loans with total ease, and
              enjoy a straightforward, frictionless library experience.
            </p>

            {/* Dynamic Hero CTA */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              {isLoading ? (
                <Skeleton className="h-11 w-44 rounded-md" />
              ) : isAuthenticated ? (
                <Link to={dashboardRoute.to}>
                  <Button size="lg" className="h-11 gap-2 px-6 shadow-sm">
                    Enter Library Dashboard
                    <ArrowRight className="size-4" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to={registerRoute.to}>
                    <Button size="lg" className="h-11 gap-2 px-6 shadow-sm">
                      Become a Member
                      <ArrowRight className="size-4" />
                    </Button>
                  </Link>
                  <Link to={loginRoute.to}>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-11 px-6 shadow-xs"
                    >
                      Sign In to Account
                    </Button>
                  </Link>
                </>
              )}
            </div>

            {/* Portfolio Showcase / Admin Exploration Callout */}
            <div className="mt-8 w-full max-w-xl rounded-xl border border-primary/20 bg-primary/5 p-4 text-left shadow-xs transition-all hover:border-primary/30">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {isAdmin ? (
                    <ShieldCheck className="size-4.5" />
                  ) : (
                    <Shield className="size-4.5" />
                  )}
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {isAdmin
                        ? "Administrator Access Active"
                        : isAuthenticated
                          ? "Currently Signed in as Patron"
                          : "Exploring this Portfolio Project?"}
                    </span>
                    <Badge
                      variant="secondary"
                      className="h-4 text-[10px] px-1.5 text-primary"
                    >
                      {isAdmin
                        ? "Admin Role"
                        : isAuthenticated
                          ? "Patron Role"
                          : "Dual Roles"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {isAdmin ? (
                      <>
                        You are currently signed in with full administrative
                        privileges. You can manage physical book inventory,
                        approve or reject loan requests, and review member loan
                        histories.
                      </>
                    ) : isAuthenticated ? (
                      <>
                        You are currently signed in as a standard{" "}
                        <strong>Patron</strong>. To test the{" "}
                        <strong>Admin & Librarian</strong> features (inventory
                        controls, circulation desk approvals, and analytics),
                        sign out and register an account using{" "}
                        <strong>email/password</strong> with the{" "}
                        <strong>Librarian / Administrator</strong> option
                        selected.
                      </>
                    ) : (
                      <>
                        Experience both sides of the system! You can register as
                        a <strong>Standard Patron</strong> (via Google or
                        credentials) to borrow books, or register via{" "}
                        <strong>email/password</strong> and check{" "}
                        <strong>Register as Librarian / Administrator</strong>{" "}
                        to unlock inventory controls, circulation desk
                        approvals, and analytics.
                      </>
                    )}
                  </p>
                  <div className="pt-1.5 flex flex-wrap items-center gap-3">
                    {isAdmin ? (
                      <Link
                        to={dashboardRoute.to}
                        className="text-xs font-semibold text-primary underline underline-offset-4 hover:opacity-80 inline-flex items-center gap-1"
                      >
                        Open Admin Dashboard
                        <ArrowRight className="size-3" />
                      </Link>
                    ) : isAuthenticated ? (
                      <>
                        <Link
                          to={dashboardRoute.to}
                          className="text-xs font-semibold text-primary underline underline-offset-4 hover:opacity-80 inline-flex items-center gap-1"
                        >
                          Go to My Dashboard
                          <ArrowRight className="size-3" />
                        </Link>
                        <span className="text-muted-foreground text-xs">•</span>
                        <button
                          type="button"
                          onClick={() =>
                            signOut({
                              callbackUrl: `${registerRoute.to}?role=admin`,
                            })
                          }
                          className="text-xs text-primary underline underline-offset-4 hover:opacity-80 cursor-pointer"
                        >
                          Sign out & Switch to Admin
                        </button>
                      </>
                    ) : (
                      <Link
                        to={registerRoute.to}
                        search={{ role: "admin" }}
                        className="text-xs font-semibold text-primary underline underline-offset-4 hover:opacity-80 inline-flex items-center gap-1"
                      >
                        Try Admin Experience
                        <ArrowRight className="size-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="mt-14 grid w-full grid-cols-2 gap-4 border-t pt-10 sm:grid-cols-4">
              <div className="flex flex-col items-center">
                <span className="text-2xl font-bold tracking-tight">100+</span>
                <span className="text-xs text-muted-foreground">
                  Curated Titles
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-bold tracking-tight">
                  7 Days
                </span>
                <span className="text-xs text-muted-foreground">
                  Lending Period
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-bold tracking-tight">
                  1-Click
                </span>
                <span className="text-xs text-muted-foreground">
                  Loan Renewal (+7d)
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-2xl font-bold tracking-tight">
                  5 Books
                </span>
                <span className="text-xs text-muted-foreground">
                  Concurrent Limit
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Services & Features Grid */}
        <section id="features" className="py-20 md:py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-14 text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Designed for Readers and Librarians
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Everything you need to discover great books, keep track of your
                loans, and run circulation smoothly.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {/* Feature 1 */}
              <Card className="shadow-xs transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Compass className="size-5" />
                  </div>
                  <CardTitle className="text-lg">Open Book Catalog</CardTitle>
                  <CardDescription>
                    Explore a wide collection across software engineering,
                    literature, finance, and human psychology. Filter by
                    category or availability.
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Real-time stock indicators show exact available copies versus
                  total copies at any moment.
                </CardContent>
              </Card>

              {/* Feature 2 */}
              <Card className="shadow-xs transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <BookmarkCheck className="size-5" />
                  </div>
                  <CardTitle className="text-lg">
                    1-Click Borrow Requests
                  </CardTitle>
                  <CardDescription>
                    Reserve physical books with a single click. Pick up your
                    reserved copy at the circulation desk when ready.
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Changed your mind? Cancel pending requests directly from your
                  patron portal to free copies for others.
                </CardContent>
              </Card>

              {/* Feature 3 */}
              <Card className="shadow-xs transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <RotateCw className="size-5" />
                  </div>
                  <CardTitle className="text-lg">
                    Self-Service Renewal
                  </CardTitle>
                  <CardDescription>
                    Need extra time to finish reading? Extend your active loans
                    by 7 days with a single click before they become overdue.
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Protected by fair-use policies so books rotate back into the
                  community in reasonable time.
                </CardContent>
              </Card>

              {/* Feature 4 */}
              <Card className="shadow-xs transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Clock className="size-5" />
                  </div>
                  <CardTitle className="text-lg">
                    Due Date Tracking & Alerts
                  </CardTitle>
                  <CardDescription>
                    Keep track of borrowed dates, expected return deadlines, and
                    loan statuses with color-coded status badges.
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Clear reminders prevent late returns and keep your patron
                  account in good standing.
                </CardContent>
              </Card>

              {/* Feature 5 */}
              <Card className="shadow-xs transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Shield className="size-5" />
                  </div>
                  <CardTitle className="text-lg">
                    Librarian Desk & Controls
                  </CardTitle>
                  <CardDescription>
                    Staff members have dedicated management tools to approve
                    requests, mark pickups, and record returns.
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Atomic inventory safeguards ensure stock counts always remain
                  accurate and verifiable.
                </CardContent>
              </Card>

              {/* Feature 6 */}
              <Card className="shadow-xs transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Users className="size-5" />
                  </div>
                  <CardTitle className="text-lg">Patron Management</CardTitle>
                  <CardDescription>
                    A unified directory for library staff to inspect patron
                    profiles, view active loans, and ensure fair circulation.
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Enforces fair-share caps so all community members have equal
                  access to high-demand books.
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Circulation Policy Section */}
        <section id="policy" className="border-t bg-muted/30 py-20 md:py-24">
          <div className="mx-auto max-w-4xl px-6">
            <div className="mb-12 text-center">
              <Badge variant="outline" className="mb-3 text-xs">
                Community Guidelines
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Library Circulation Rules
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Our circulation rules are transparent and designed to keep books
                circulating fairly throughout our community.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <Card className="bg-background shadow-xs">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Calendar className="size-5 text-primary" />
                    <CardTitle className="text-base">
                      7-Day Loan Period
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Every checked-out title is loaned for standard periods of 7
                  days starting from the day it is picked up at the library
                  desk.
                </CardContent>
              </Card>

              <Card className="bg-background shadow-xs">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <RotateCw className="size-5 text-primary" />
                    <CardTitle className="text-base">
                      1 Renewal Allowed (+7 Days)
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Patrons may extend an active loan once for an additional 7
                  days, provided the book is not overdue. Overdue loans must be
                  returned promptly.
                </CardContent>
              </Card>

              <Card className="bg-background shadow-xs">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <BookOpen className="size-5 text-primary" />
                    <CardTitle className="text-base">
                      5-Book Active Limit
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Each patron can hold up to 5 concurrent active loans or
                  pending reservations to ensure collection availability for all
                  members.
                </CardContent>
              </Card>

              <Card className="bg-background shadow-xs">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-5 text-primary" />
                    <CardTitle className="text-base">
                      Instant Self-Cancellation
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Pending requests that have not yet been checked out can be
                  cancelled anytime, immediately releasing the copy back to
                  shelves.
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="border-t py-16">
          <div className="mx-auto flex max-w-4xl flex-col items-center px-6 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Start Exploring Simple Library Today
            </h2>
            <p className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
              Browse the catalog, request books, and manage your reading journey
              from any device.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {isLoading ? (
                <Skeleton className="h-10 w-36 rounded-md" />
              ) : isAuthenticated ? (
                <Link to={dashboardRoute.to}>
                  <Button size="lg" className="gap-2 shadow-xs">
                    Go to Your Dashboard
                    <ArrowRight className="size-4" />
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to={registerRoute.to}>
                    <Button size="lg" className="gap-2 shadow-xs">
                      Join as Member
                      <ArrowRight className="size-4" />
                    </Button>
                  </Link>
                  <Link to={registerRoute.to} search={{ role: "admin" }}>
                    <Button
                      size="lg"
                      variant="outline"
                      className="gap-2 shadow-xs"
                    >
                      <Shield className="size-4 text-primary" />
                      Explore as Admin
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-8 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <div className="flex items-center gap-2">
            <Library className="size-4 text-primary" />
            <span className="font-semibold text-foreground">
              Simple Library
            </span>
            <span>— Community Library Management System</span>
          </div>
          <p>
            © {new Date().getFullYear()} Simple Library. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

