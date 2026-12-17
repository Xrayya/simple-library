import { BookTable } from "#/components/book-table.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "#/components/ui/alert-dialog.tsx";
import { Badge } from "#/components/ui/badge.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "#/components/ui/card.tsx";
import { Checkbox } from "#/components/ui/checkbox.tsx";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "#/components/ui/collapsible.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Label } from "#/components/ui/label.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Route as analyticsRoute } from "#/routes/_auth/dashboard/analytics.tsx";
import {
  bookCategories,
  BorrowingStatus,
  UserRole,
  type Book,
  type BookFilter,
  type Borrowing,
} from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import {
  adminStatsQueryOptions,
  bookListOptions,
  patronStatsQueryOptions,
  userActiveBorrowingsOptions,
} from "#/lib/query.ts";
import { useSession } from "@hono/auth-js/react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type PaginationState, type SortingState } from "@tanstack/react-table";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  X,
} from "lucide-react";
import { useDeferredValue, useState } from "react";
import { z } from "zod";

const booleanQueryParam = z
  .union([
    z.boolean(),
    z.enum(["true", "false"]).transform((v) => v === "true"),
  ])
  .optional();

const searchSchema = z.object({
  id: z.string().optional(),
  searchString: z.string().optional(),
  title: z.string().min(1).max(500).optional(),
  categoryName: z.string().optional(),
  publisher: z.string().optional(),
  minYear: z.coerce.number().optional(),
  maxYear: z.coerce.number().optional(),
  availableOnly: booleanQueryParam,
  pageIndex: z.coerce.number().min(0).optional(),
  pageSize: z.coerce.number().min(1).optional(),
  sortBy: z.string().optional(),
  sortDesc: booleanQueryParam,
});

export const Route = createFileRoute("/_auth/dashboard/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search: bookFilter }) => ({ bookFilter }),
  loader: async ({ deps: { bookFilter }, context }) => {
    const bookData = await context.queryClient.query({
      ...bookListOptions(bookFilter),
      staleTime: "static",
    });

    return { bookData };
  },
  component: RouteComponent,
});

function ActionCell({
  book,
  activeBorrowing,
  userId,
}: {
  book: Book;
  activeBorrowing?: Borrowing;
  userId?: string;
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (bookId: string) => {
      if (!userId) {
        throw new Error("User not authenticated");
      }
      const res = await backend.borrowings.$post({
        json: {
          userId,
          bookId,
        },
      });
      if (!res.ok) {
        const err = (await res
          .json()
          .catch(() => ({ message: "Failed to borrow book" }))) as {
          message?: string;
        };
        throw new Error(err.message || "Failed to borrow book");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["user-active-borrowings"] });
      queryClient.invalidateQueries({ queryKey: ["borrowed-books"] });
      queryClient.invalidateQueries({ queryKey: ["admin-borrowings"] });
    },
  });

  // If user already has an active loan/request for this book
  if (activeBorrowing) {
    switch (activeBorrowing.status) {
      case BorrowingStatus.Requested:
        return (
          <Badge
            variant="outline"
            className="border-amber-500/30 text-amber-500"
          >
            Requested
          </Badge>
        );
      case BorrowingStatus.ReadyToPickUp:
        return (
          <Badge variant="outline" className="border-blue-500/30 text-blue-500">
            Ready to Pick Up
          </Badge>
        );
      case BorrowingStatus.Borrowed:
        return (
          <Badge
            variant="outline"
            className="border-emerald-500/30 text-emerald-500"
          >
            Borrowed
          </Badge>
        );
      case BorrowingStatus.Overdue:
        return <Badge variant="destructive">Overdue</Badge>;
      default:
        break;
    }
  }

  // If book has no copies left
  if (book.availableCopies <= 0) {
    return <Badge variant="secondary">Out of Stock</Badge>;
  }

  // Otherwise, allow borrowing
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => e.stopPropagation()}
            disabled={mutation.isPending}
          >
            Borrow
          </Button>
        }
      />
      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Borrowing</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to borrow &ldquo;{book.title}&rdquo;?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => mutation.mutate(book.id)}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Borrowing..." : "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type AdvancedFormValues = {
  title: string;
  categoryName: string;
  publisher: string;
  minYear: string;
  maxYear: string;
  availableOnly: boolean;
};

const defaultFormValues: AdvancedFormValues = {
  title: "",
  categoryName: "all",
  publisher: "",
  minYear: "",
  maxYear: "",
  availableOnly: false,
};

function DashboardStatsBanner({ isAdmin }: { isAdmin: boolean }) {
  if (isAdmin) {
    return <AdminDashboardStatsSummary />;
  }
  return <PatronDashboardStatsSummary />;
}

function PatronDashboardStatsSummary() {
  const { data: stats, isLoading } = useQuery(patronStatsQueryOptions());

  if (isLoading || !stats) {
    return null;
  }

  const quotaPercent = Math.min(
    100,
    Math.round((stats.activeLoansCount / stats.maxActiveLoans) * 100),
  );

  return (
    <Card className="border-border/60 bg-muted/20">
      <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-5">
        <div className="flex items-center gap-2">
          <BookOpen className="size-4 text-primary" />
          <CardTitle className="text-sm font-semibold">
            My Reading Snapshot
          </CardTitle>
        </div>
        <Link
          to={analyticsRoute.to}
          className="inline-flex items-center text-xs font-medium text-primary hover:underline"
        >
          <span>View Insights</span>
          <ArrowRight className="ml-1 size-3" />
        </Link>
      </CardHeader>
      <CardContent className="pb-4 px-5">
        <div className="grid gap-4 sm:grid-cols-3">
          {/* Quota */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Borrowing Quota</span>
              <span className="font-semibold text-foreground">
                {stats.activeLoansCount} / {stats.maxActiveLoans} Books
              </span>
            </div>
            <Progress value={quotaPercent} />
          </div>

          {/* Due Date Watch */}
          <div className="space-y-1 text-xs">
            <div className="text-muted-foreground">Due Date Status</div>
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              {stats.isOverdue ? (
                <>
                  <ShieldAlert className="size-3.5 text-destructive" />
                  <span className="text-destructive font-semibold">
                    {stats.overdueCount} Overdue Item
                    {stats.overdueCount > 1 ? "s" : ""}
                  </span>
                </>
              ) : stats.earliestDueDate ? (
                <>
                  <Calendar className="size-3.5 text-primary" />
                  <span>
                    Due{" "}
                    {new Date(stats.earliestDueDate).toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                      },
                    )}
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                  <span>All caught up</span>
                </>
              )}
            </div>
          </div>

          {/* Lifetime Milestones */}
          <div className="space-y-1 text-xs">
            <div className="text-muted-foreground">Reading Journey</div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">
                {stats.lifetimeLoansCount} Books Read
              </span>
              {stats.favoriteCategory && (
                <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                  {stats.favoriteCategory}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminDashboardStatsSummary() {
  const { data: stats, isLoading } = useQuery(adminStatsQueryOptions());

  if (isLoading || !stats) {
    return null;
  }

  return (
    <Card className="border-border/60 bg-muted/20">
      <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="size-4 text-blue-500" />
          <CardTitle className="text-sm font-semibold">
            Library Circulation Pulse
          </CardTitle>
        </div>
        <Link
          to={analyticsRoute.to}
          className="inline-flex items-center text-xs font-medium text-primary hover:underline"
        >
          <span>Full Analytics</span>
          <ArrowRight className="ml-1 size-3" />
        </Link>
      </CardHeader>
      <CardContent className="pb-4 px-5">
        <div className="grid gap-4 sm:grid-cols-3">
          {/* Active Pipeline */}
          <div className="space-y-1 text-xs">
            <div className="text-muted-foreground">Active Pipeline</div>
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <span>{stats.totalActiveLoans} Loans in Motion</span>
              <Badge variant="outline" className="text-[10px]">
                {stats.statusCounts.requested} Req /{" "}
                {stats.statusCounts.readyToPickUp} Ready
              </Badge>
            </div>
          </div>

          {/* Inventory Utilization */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Inventory In Use</span>
              <span className="font-semibold text-foreground">
                {stats.inventoryUtilizationRate}% ({stats.borrowedCopies}/
                {stats.totalCopies})
              </span>
            </div>
            <Progress value={stats.inventoryUtilizationRate} />
          </div>

          {/* Circulation Health */}
          <div className="space-y-1 text-xs">
            <div className="text-muted-foreground">Circulation Health</div>
            <div className="flex items-center gap-1.5 font-semibold">
              {stats.statusCounts.overdue > 0 ? (
                <>
                  <ShieldAlert className="size-3.5 text-destructive" />
                  <span className="text-destructive">
                    {stats.statusCounts.overdue} Overdue Loan
                    {stats.statusCounts.overdue > 1 ? "s" : ""}
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5 text-emerald-500" />
                  <span className="text-emerald-700 dark:text-emerald-400">
                    Zero Overdue Records
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RouteComponent() {
  const ddd = Route.useLoaderData();

  console.log(ddd);

  const { data: session } = useSession();
  const userId = session?.user?.id;
  const isAdmin =
    (session?.user as { role?: number } | undefined)?.role === UserRole.Admin;
  const [globalFilter, setGlobalFilter] = useState("");
  const deferredFilter = useDeferredValue(globalFilter);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  type AdvancedCriteria = Omit<
    BookFilter,
    "searchString" | "pagination" | "sorting"
  >;
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedCriteria>({});

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 5,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const form = useForm({
    defaultValues: defaultFormValues,
    onSubmit: async ({ value }) => {
      setAdvancedFilters({
        title: value.title.trim() || undefined,
        categoryName:
          value.categoryName === "all" ? undefined : value.categoryName,
        publisher: value.publisher.trim() || undefined,
        minYear: value.minYear ? Number(value.minYear) : undefined,
        maxYear: value.maxYear ? Number(value.maxYear) : undefined,
        availableOnly: value.availableOnly || undefined,
      });
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
  });

  const handleReset = () => {
    form.reset();
    setAdvancedFilters({});
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const activeFilterCount = Object.values(advancedFilters).filter(
    (v) => v !== undefined && v !== "",
  ).length;

  const { data, isPending, isFetching, isPlaceholderData, error } = useQuery(
    bookListOptions({
      searchString: deferredFilter,
      ...advancedFilters,
      ...pagination,
      sortBy: sorting[0]?.id || undefined,
      sortDesc: sorting[0]?.desc || undefined,
    }),
  );

  const { data: activeBorrowings } = useQuery({
    ...userActiveBorrowingsOptions(userId ?? ""),
    enabled: Boolean(userId),
  });

  // Initial loading only
  if (isPending && !data) {
    return (
      <div className="flex flex-col gap-6 p-8">
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-80" />
          <Skeleton className="h-9 w-36" />
        </div>
        <Skeleton className="h-80 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-destructive">
        Error occurred loading books...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 p-8">
      <DashboardStatsBanner isAdmin={isAdmin} />

      <section>
        <div className="mb-4 flex flex-col gap-1">
          <h3 className="text-lg font-semibold">Books</h3>
          <p className="text-sm text-muted-foreground">
            Explore and search available library books.
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Input
              value={globalFilter ?? ""}
              onChange={(e) => {
                setGlobalFilter(e.target.value);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
              }}
              placeholder="Search books by title or description..."
              className="max-w-sm"
            />

            <Collapsible
              open={isAdvancedOpen}
              onOpenChange={setIsAdvancedOpen}
              className="w-full sm:w-auto"
            >
              <CollapsibleTrigger
                render={
                  <Button variant="outline" className="flex items-center gap-2">
                    <SlidersHorizontal className="size-4" />
                    <span>Advanced Search</span>
                    {activeFilterCount > 0 && (
                      <Badge
                        variant="secondary"
                        className="px-1.5 py-0 text-xs"
                      >
                        {activeFilterCount}
                      </Badge>
                    )}
                    <ChevronDown
                      className={`size-3.5 transition-transform duration-200 ${
                        isAdvancedOpen ? "rotate-180" : ""
                      }`}
                    />
                  </Button>
                }
              />
            </Collapsible>

            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
                Clear advanced filters
              </Button>
            )}
          </div>

          <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
            <CollapsibleContent className="animate-in duration-200 fade-in slide-in-from-top-2">
              <Card className="mt-2">
                <CardHeader>
                  <CardTitle>Advanced Book Search</CardTitle>
                  <CardDescription>
                    Filter books by specific attributes including title,
                    category, publisher, year, or availability.
                  </CardDescription>
                </CardHeader>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    form.handleSubmit();
                  }}
                >
                  <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <form.Field
                      name="title"
                      children={(field) => (
                        <div className="space-y-1.5">
                          <Label htmlFor={field.name}>Title</Label>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="e.g. Clean Code"
                          />
                        </div>
                      )}
                    />

                    <form.Field
                      name="categoryName"
                      children={(field) => (
                        <div className="space-y-1.5">
                          <Label htmlFor={field.name}>Category</Label>
                          <Select
                            value={field.state.value}
                            onValueChange={(val) =>
                              field.handleChange(val as string)
                            }
                          >
                            <SelectTrigger id={field.name} className="w-full">
                              <SelectValue placeholder="All Categories" />
                            </SelectTrigger>
                            <SelectContent side="bottom">
                              <SelectItem value="all">
                                All Categories
                              </SelectItem>
                              {bookCategories.map((cat) => (
                                <SelectItem key={cat} value={cat}>
                                  {cat}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    />

                    <form.Field
                      name="publisher"
                      children={(field) => (
                        <div className="space-y-1.5">
                          <Label htmlFor={field.name}>Publisher</Label>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="e.g. O'Reilly"
                          />
                        </div>
                      )}
                    />

                    <form.Field
                      name="minYear"
                      children={(field) => (
                        <div className="space-y-1.5">
                          <Label htmlFor={field.name}>
                            Published From (Year)
                          </Label>
                          <Input
                            id={field.name}
                            name={field.name}
                            type="number"
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="e.g. 2000"
                          />
                        </div>
                      )}
                    />

                    <form.Field
                      name="maxYear"
                      children={(field) => (
                        <div className="space-y-1.5">
                          <Label htmlFor={field.name}>
                            Published To (Year)
                          </Label>
                          <Input
                            id={field.name}
                            name={field.name}
                            type="number"
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="e.g. 2026"
                          />
                        </div>
                      )}
                    />

                    <form.Field
                      name="availableOnly"
                      children={(field) => (
                        <div className="flex flex-col justify-end space-y-2 pb-1">
                          <div className="flex items-center gap-2">
                            <Checkbox
                              id={field.name}
                              checked={field.state.value}
                              onCheckedChange={(checked) =>
                                field.handleChange(Boolean(checked))
                              }
                            />
                            <Label
                              htmlFor={field.name}
                              className="cursor-pointer text-sm"
                            >
                              Available copies only
                            </Label>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Hide books currently out of stock
                          </p>
                        </div>
                      )}
                    />
                  </CardContent>

                  <CardFooter className="flex items-center justify-end gap-2 border-t pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleReset}
                      className="flex items-center gap-1.5"
                    >
                      <RotateCcw className="size-3.5" />
                      Reset
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      className="flex items-center gap-1.5"
                    >
                      <Search className="size-3.5" />
                      Apply Filters
                    </Button>
                  </CardFooter>
                </form>
              </Card>
            </CollapsibleContent>
          </Collapsible>

          <div
            className={
              isFetching || isPlaceholderData
                ? "opacity-60 transition-opacity"
                : "transition-opacity"
            }
          >
            <BookTable
              books={data?.books}
              totalBookCount={data?.totalBookCount}
              globalFilter={globalFilter}
              onGlobalFilterChange={(updater) => {
                setGlobalFilter(updater);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
              }}
              pagination={pagination}
              onPaginationChange={setPagination}
              sorting={sorting}
              onSortingChange={setSorting}
              additionalColumn={[
                {
                  id: "actions",
                  header: "Actions",
                  cell: (info) => {
                    const activeBorrowing = activeBorrowings?.find(
                      (b) => b.bookId === info.row.original.id,
                    );
                    return (
                      <ActionCell
                        book={info.row.original}
                        activeBorrowing={activeBorrowing}
                        userId={userId}
                      />
                    );
                  },
                },
              ]}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
