import { Route as adminBorrowingsRoute } from "#/routes/_auth/dashboard/admin/borrowings.tsx";
import { Route as borrowingRoute } from "#/routes/_auth/dashboard/borrowing.tsx";
import { Route as dashboardRoute } from "#/routes/_auth/dashboard/index.tsx";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { UserRole } from "#/data.ts";
import {
  adminStatsQueryOptions,
  patronStatsQueryOptions,
} from "#/lib/query.ts";
import { useSession } from "@hono/auth-js/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BookCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Layers,
  Library,
  PieChart,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

export const Route = createFileRoute("/_auth/dashboard/analytics")({
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { data: session } = useSession();
  const isAdmin =
    (session?.user as { role?: number } | undefined)?.role === UserRole.Admin;

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to={dashboardRoute.to}
              className={buttonVariants({
                variant: "ghost",
                size: "sm",
                className: "gap-1.5 text-muted-foreground",
              })}
            >
              <ArrowLeft className="size-4" />
              <span>Back to Catalog</span>
            </Link>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            {isAdmin
              ? "Library Intelligence & Analytics"
              : "My Reading Insights"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? "Real-time circulation metrics, inventory turnover, and patron engagement trends."
              : "Track your personal reading activity, loan deadlines, and library standing."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin ? (
            <Link
              to={adminBorrowingsRoute.to}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Layers className="mr-1.5 size-4" />
              <span>Circulation Desk</span>
            </Link>
          ) : (
            <Link
              to={borrowingRoute.to}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <BookOpen className="mr-1.5 size-4" />
              <span>My Active Loans</span>
            </Link>
          )}
        </div>
      </div>

      {isAdmin ? <AdminAnalyticsView /> : <PatronAnalyticsView />}
    </div>
  );
}

// ==========================================
// PATRON ANALYTICS VIEW
// ==========================================
function PatronAnalyticsView() {
  const { data: stats, isLoading, error } = useQuery(patronStatsQueryOptions());

  if (isLoading) {
    return <AnalyticsLoadingSkeleton />;
  }

  if (error || !stats) {
    return (
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2">
            <AlertTriangle className="size-5" />
            Unable to load reading insights
          </CardTitle>
          <CardDescription>
            {error instanceof Error ? error.message : "Please try again later."}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const quotaPercent = Math.min(
    100,
    Math.round((stats.activeLoansCount / stats.maxActiveLoans) * 100),
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Overdue Alert Banner if applicable */}
      {stats.isOverdue && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive dark:bg-destructive/20">
          <div className="flex items-center gap-3">
            <ShieldAlert className="size-6 shrink-0" />
            <div>
              <p className="font-semibold text-sm">
                Attention Required: You have {stats.overdueCount} overdue item
                {stats.overdueCount > 1 ? "s" : ""}.
              </p>
              <p className="text-xs opacity-90">
                Please return your overdue books as soon as possible to restore
                active borrowing privileges.
              </p>
            </div>
          </div>
          <Link
            to={borrowingRoute.to}
            className={buttonVariants({
              variant: "destructive",
              size: "sm",
              className: "shrink-0",
            })}
          >
            Review Loans
          </Link>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Active Quota Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Borrowing Quota
            </CardTitle>
            <BookOpen className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.activeLoansCount} / {stats.maxActiveLoans}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.maxActiveLoans - stats.activeLoansCount} loan slot
              {stats.maxActiveLoans - stats.activeLoansCount !== 1
                ? "s"
                : ""}{" "}
              remaining
            </p>
            <div className="mt-3">
              <Progress value={quotaPercent} />
            </div>
          </CardContent>
        </Card>

        {/* On-Time Standing Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              On-Time Standing
            </CardTitle>
            <CheckCircle2 className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.onTimeRate}%</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.returnedOnTimeCount} of {stats.returnedCount} returned on
              time
            </p>
            <div className="mt-3">
              <Badge
                variant="outline"
                className={
                  stats.onTimeRate >= 90
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                }
              >
                {stats.onTimeRate >= 90
                  ? "Excellent Standing"
                  : "Caution: Due Dates"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Lifetime Books Read */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lifetime Books
            </CardTitle>
            <BookCheck className="size-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.lifetimeLoansCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.returnedCount} finished & returned
            </p>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="size-3.5 text-amber-500" />
              <span>
                Favorite: {stats.favoriteCategory ?? "Diverse Reader"}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Next Due Date Watch */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Next Due Date
            </CardTitle>
            <Calendar className="size-4 text-violet-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.earliestDueDate
                ? new Date(stats.earliestDueDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                : "No Deadlines"}
            </div>
            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
              {stats.earliestDueBookTitle
                ? `"${stats.earliestDueBookTitle}"`
                : "All items returned or no loans"}
            </p>
            <div className="mt-3">
              <Link
                to={borrowingRoute.to}
                className="inline-flex items-center text-xs font-medium text-primary hover:underline"
              >
                View loan timeline
                <ArrowUpRight className="ml-1 size-3" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown & Reading Habits */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Compass className="size-4 text-primary" />
              Favorite Categories
            </CardTitle>
            <CardDescription>
              Breakdown of your reading topics across all borrowed books
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            {stats.categoryBreakdown.length === 0 ? (
              <div className="flex h-36 flex-col items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                <Library className="mb-2 size-6 opacity-40" />
                No reading history recorded yet. Explore the catalog to start!
              </div>
            ) : (
              stats.categoryBreakdown.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {cat.category}
                    </span>
                    <span className="text-muted-foreground">
                      {cat.count} book{cat.count !== 1 ? "s" : ""} (
                      {cat.percentage}%)
                    </span>
                  </div>
                  <Progress value={cat.percentage} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Quick Tips & Library Guidelines */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Clock className="size-4 text-primary" />
              Borrowing Guidelines & Tips
            </CardTitle>
            <CardDescription>
              Keep your account in good standing and maximize reading perks
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5 text-sm">
            <div className="flex gap-3">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                1
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">
                  7-Day Standard Loan Period:
                </strong>{" "}
                All physical items are loaned for 7 days from the moment of
                pickup approval.
              </p>
            </div>
            <Separator />
            <div className="flex gap-3">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                2
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">
                  1-Click Renewal Extension:
                </strong>{" "}
                You can extend active loans once by an extra +7 days if the book
                is not yet overdue.
              </p>
            </div>
            <Separator />
            <div className="flex gap-3">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                3
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Overdue Safeguards:</strong>{" "}
                Carrying any overdue book temporarily freezes your ability to
                request new catalog titles.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ==========================================
// ADMIN / LIBRARIAN ANALYTICS VIEW
// ==========================================
function AdminAnalyticsView() {
  const { data: stats, isLoading, error } = useQuery(adminStatsQueryOptions());

  if (isLoading) {
    return <AnalyticsLoadingSkeleton />;
  }

  if (error || !stats) {
    return (
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2">
            <AlertTriangle className="size-5" />
            Unable to load library analytics
          </CardTitle>
          <CardDescription>
            {error instanceof Error ? error.message : "Please try again later."}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* High-level Operational Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Active Circulation */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Pipeline
            </CardTitle>
            <TrendingUp className="size-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalActiveLoans}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.statusCounts.borrowed} currently on loan
            </p>
            <div className="mt-3 flex gap-2">
              <Badge variant="outline" className="text-[10px]">
                {stats.statusCounts.requested} Requested
              </Badge>
              <Badge variant="outline" className="text-[10px]">
                {stats.statusCounts.readyToPickUp} Ready
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Inventory Stock & Utilization */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Inventory Utilization
            </CardTitle>
            <Layers className="size-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.inventoryUtilizationRate}%
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.borrowedCopies} of {stats.totalCopies} copies in
              circulation
            </p>
            <div className="mt-3">
              <Progress value={stats.inventoryUtilizationRate} />
            </div>
          </CardContent>
        </Card>

        {/* Overdue Attention Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Overdue Alerts
            </CardTitle>
            <ShieldAlert
              className={`size-4 ${stats.statusCounts.overdue > 0 ? "text-destructive" : "text-muted-foreground"}`}
            />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.statusCounts.overdue}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Books past return deadline
            </p>
            <div className="mt-3">
              <Badge
                variant="outline"
                className={
                  stats.statusCounts.overdue > 0
                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                    : "border-muted text-muted-foreground"
                }
              >
                {stats.statusCounts.overdue > 0
                  ? "Requires Follow-up"
                  : "All Clear"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Patron Engagement Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Patron Engagement
            </CardTitle>
            <Users className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.activePatronsCount} / {stats.totalPatrons}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Active borrowers vs registered patrons
            </p>
            <div className="mt-3">
              <Progress
                value={
                  stats.totalPatrons > 0
                    ? Math.round(
                        (stats.activePatronsCount / stats.totalPatrons) * 100,
                      )
                    : 0
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Status Breakdown & Zero-Stock Notice */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Loan Status Pipeline */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <PieChart className="size-4 text-primary" />
              Circulation Pipeline Distribution
            </CardTitle>
            <CardDescription>
              All borrowings segmented by current lifecycle stage
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-lg border bg-muted/20 p-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Pending Request
                </span>
                <p className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400">
                  {stats.statusCounts.requested}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Staff action needed
                </span>
              </div>

              <div className="rounded-lg border bg-muted/20 p-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Ready for Pickup
                </span>
                <p className="mt-1 text-xl font-bold text-blue-600 dark:text-blue-400">
                  {stats.statusCounts.readyToPickUp}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Awaiting patron
                </span>
              </div>

              <div className="rounded-lg border bg-muted/20 p-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Active Loans
                </span>
                <p className="mt-1 text-xl font-bold text-primary">
                  {stats.statusCounts.borrowed}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Currently checked out
                </span>
              </div>

              <div className="rounded-lg border bg-muted/20 p-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Overdue Items
                </span>
                <p className="mt-1 text-xl font-bold text-destructive">
                  {stats.statusCounts.overdue}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Past return deadline
                </span>
              </div>

              <div className="rounded-lg border bg-muted/20 p-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Returned
                </span>
                <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {stats.statusCounts.returned}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Successfully completed
                </span>
              </div>

              <div className="rounded-lg border bg-muted/20 p-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Rejected / Cancelled
                </span>
                <p className="mt-1 text-xl font-bold text-muted-foreground">
                  {stats.statusCounts.rejected}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  Dismissed records
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Shelf Stock & Zero-Stock Alert */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Shelf Inventory
            </CardTitle>
            <CardDescription>Physical book copy availability</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">
                  Available on Shelf
                </span>
                <span className="font-semibold text-foreground">
                  {stats.availableCopies} copies
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">
                  Total Catalog Stock
                </span>
                <span className="font-semibold text-foreground">
                  {stats.totalCopies} copies ({stats.totalBooks} titles)
                </span>
              </div>
            </div>

            <Separator />

            {stats.zeroStockBooksCount > 0 ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-800 dark:text-amber-300">
                <div className="flex items-center gap-2 font-medium text-xs">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>
                    {stats.zeroStockBooksCount} title
                    {stats.zeroStockBooksCount !== 1 ? "s" : ""} completely out
                    of stock
                  </span>
                </div>
                <p className="mt-1 text-[11px] opacity-80">
                  Consider acquiring additional physical copies for high-demand
                  titles.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-800 dark:text-emerald-300">
                <div className="flex items-center gap-2 font-medium text-xs">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>All titles have shelf availability</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top 5 Most Borrowed Books & Category Popularity */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Top 5 Books */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Sparkles className="size-4 text-amber-500" />
              Top 5 Most In-Demand Books
            </CardTitle>
            <CardDescription>
              Ranked by total historical circulation volume
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-3.5">
            {stats.topBorrowedBooks.length === 0 ? (
              <div className="flex h-36 flex-col items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                <BookOpen className="mb-2 size-6 opacity-40" />
                No borrowings recorded yet.
              </div>
            ) : (
              stats.topBorrowedBooks.map((book, index) => (
                <div
                  key={book.bookId}
                  className="flex items-center justify-between gap-3 rounded-lg border p-2.5 transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
                      #{index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium leading-none">
                        {book.title}
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {book.publisher} • {book.category}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="shrink-0 text-xs">
                    {book.borrowCount} borrow{book.borrowCount !== 1 ? "s" : ""}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Compass className="size-4 text-primary" />
              Genre & Category Demand
            </CardTitle>
            <CardDescription>
              Borrowing velocity segmented by collection category
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-4">
            {stats.categoryBreakdown.length === 0 ? (
              <div className="flex h-36 flex-col items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                <Library className="mb-2 size-6 opacity-40" />
                No categories populated yet.
              </div>
            ) : (
              stats.categoryBreakdown.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">
                      {cat.category} ({cat.totalBooks} titles)
                    </span>
                    <span className="text-muted-foreground">
                      {cat.borrowCount} circulations
                    </span>
                  </div>
                  <Progress
                    value={
                      stats.totalActiveLoans > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (cat.borrowCount / stats.totalActiveLoans) * 100,
                            ),
                          )
                        : 0
                    }
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AnalyticsLoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
              <Skeleton className="mt-2 h-3 w-32" />
              <Skeleton className="mt-4 h-2 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
