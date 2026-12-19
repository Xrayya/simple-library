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
import { Input } from "#/components/ui/input.tsx";
import { toast } from "#/components/ui/toast.tsx";
import { BorrowingStatus, type BorrowedBook } from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import { userBorrowedBookListOptions } from "#/lib/query.ts";
import { bookSearchSchema } from "#/lib/schema.ts";
import { formatDate } from "#/lib/utils.ts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import {
  type OnChangeFn,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { useState } from "react";

export const Route = createFileRoute("/_auth/dashboard/borrowing")({
  validateSearch: bookSearchSchema,
  loaderDeps: ({ search: bookFilter }) => ({ bookFilter }),
  loader: async ({ deps: { bookFilter }, context }) => {
    const bookData = await context.queryClient.query({
      ...userBorrowedBookListOptions(context.session.user.id ?? "", bookFilter),
      staleTime: "static",
    });

    return { bookData, session: context.session };
  },
  component: RouteComponent,
});

function StatusCell({ status }: { status?: BorrowingStatus }) {
  switch (status) {
    case BorrowingStatus.Requested:
      return (
        <Badge variant="outline" className="border-amber-500/30 text-amber-500">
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
    case BorrowingStatus.Returned:
      return <Badge variant="secondary">Returned</Badge>;
    case BorrowingStatus.Overdue:
      return <Badge variant="destructive">Overdue</Badge>;
    case BorrowingStatus.Rejected:
      return (
        <Badge variant="outline" className="border-red-500/30 text-red-500">
          Rejected
        </Badge>
      );
    default:
      return <span className="text-xs text-muted-foreground">-</span>;
  }
}

function RouteComponent() {
  const { searchString, pageIndex, pageSize, sortBy, sortDesc } =
    Route.useSearch();
  const { bookData: data } = Route.useLoaderData();

  const navigate = useNavigate({ from: Route.fullPath });

  const isFetching = useRouterState({
    select: (s) => s.isLoading && s.location.pathname == Route.path,
  });

  const handleGlobalFilterChange: OnChangeFn<string> = (updater) => {
    const nextGlobalFilter =
      typeof updater === "function" ? updater(searchString ?? "") : updater;

    navigate({
      replace: true,
      search: (prev) => ({
        ...prev,
        searchString: nextGlobalFilter,
        pageIndex: 0,
      }),
    });
  };

  const handlePaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const nextPagination =
      typeof updater === "function"
        ? updater({ pageIndex: pageIndex ?? 0, pageSize: pageSize ?? 5 })
        : updater;

    navigate({
      search: (prev) => ({
        ...prev,
        pageIndex: nextPagination.pageIndex,
        pageSize: nextPagination.pageSize,
      }),
    });
  };

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    const nextSorting =
      typeof updater === "function"
        ? updater(sortBy ? [{ id: sortBy, desc: sortDesc ?? false }] : [])
        : updater;
    const nextSort = nextSorting[0];

    navigate({
      search: (prev) => ({
        ...prev,
        pageIndex: 0,
        sortBy: nextSort ? (nextSort.id as typeof sortBy) : undefined,
        sortOrder: nextSort ? (nextSort.desc ? "desc" : "asc") : undefined,
      }),
    });
  };

  const queryClient = useQueryClient();
  const [cancellingBorrowingId, setCancellingBorrowingId] = useState<
    string | null
  >(null);

  const cancelMutation = useMutation({
    mutationFn: async (borrowingId: string) => {
      setCancellingBorrowingId(borrowingId);
      const res = await backend.borrowings[":borrowingId"].cancel.$post({
        param: { borrowingId },
      });

      if (!res.ok) {
        const payload = (await res.json()) as {
          error?: { message?: string };
        };
        throw new Error(
          payload?.error?.message || "Failed to cancel borrowing request",
        );
      }

      return res.json();
    },
    onSuccess: () => {
      toast.add({
        type: "success",
        description: "Borrowing request cancelled successfully",
      });
      setCancellingBorrowingId(null);
      queryClient.invalidateQueries({ queryKey: ["borrowed-books"] });
      queryClient.invalidateQueries({ queryKey: ["user-active-borrowings"] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
    onError: (err: Error) => {
      toast.add({
        type: "error",
        description: err.message || "Failed to cancel borrowing request",
      });
      setCancellingBorrowingId(null);
    },
  });

  const [renewingBorrowingId, setRenewingBorrowingId] = useState<string | null>(
    null,
  );

  const renewMutation = useMutation({
    mutationFn: async (borrowingId: string) => {
      setRenewingBorrowingId(borrowingId);
      const res = await backend.borrowings[":borrowingId"].renew.$post({
        param: { borrowingId },
      });

      if (!res.ok) {
        const payload = (await res.json()) as {
          error?: { message?: string };
        };
        throw new Error(payload?.error?.message || "Failed to renew borrowing");
      }

      return res.json();
    },
    onSuccess: () => {
      toast.add({
        type: "success",
        description: "Loan renewed successfully for +7 days",
      });
      setRenewingBorrowingId(null);
      queryClient.invalidateQueries({ queryKey: ["borrowed-books"] });
      queryClient.invalidateQueries({ queryKey: ["user-active-borrowings"] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
    },
    onError: (err: Error) => {
      toast.add({
        type: "error",
        description: err.message || "Failed to renew borrowing",
      });
      setRenewingBorrowingId(null);
    },
  });

  return (
    <div className="flex flex-col gap-10 p-8">
      <section>
        <div className="mb-4 flex flex-col gap-1">
          <h3 className="text-lg font-semibold">My Borrowed Books</h3>
          <p className="text-sm text-muted-foreground">
            Track your requested, borrowed, and past returned library books.
          </p>
        </div>
        <div className="space-y-4">
          <Input
            value={searchString ?? ""}
            onChange={(e) => {
              handleGlobalFilterChange(e.target.value);
            }}
            placeholder="Search borrowed books..."
            className="max-w-sm"
          />
          <div
            className={
              isFetching
                ? "opacity-60 transition-opacity"
                : "transition-opacity"
            }
          >
            <BookTable
              books={data?.books}
              totalBookCount={data?.totalBookCount}
              globalFilter={searchString ?? ""}
              onGlobalFilterChange={handleGlobalFilterChange}
              pagination={{
                pageIndex: pageIndex ?? 0,
                pageSize: pageSize ?? 5,
              }}
              onPaginationChange={handlePaginationChange}
              sorting={sortBy ? [{ id: sortBy, desc: sortDesc ?? false }] : []}
              onSortingChange={handleSortingChange}
              additionalColumn={[
                {
                  id: "status",
                  header: "Status",
                  cell: (info) => (
                    <StatusCell
                      status={(info.row.original as BorrowedBook).status}
                    />
                  ),
                },
                {
                  id: "dueDate",
                  header: "Due Date",
                  cell: (info) => {
                    const original = info.row.original as BorrowedBook;
                    const dueDateStr = formatDate(original.dueDate);
                    const isOverdue =
                      original.status === BorrowingStatus.Overdue;
                    return (
                      <span
                        className={
                          isOverdue
                            ? "font-medium text-rose-500 dark:text-rose-400"
                            : "text-muted-foreground"
                        }
                      >
                        {dueDateStr}
                      </span>
                    );
                  },
                },
                {
                  id: "actions",
                  header: "Actions",
                  cell: (info) => {
                    const original = info.row.original as BorrowedBook;
                    if (original.status === BorrowingStatus.Requested) {
                      const isCancelling =
                        cancelMutation.isPending &&
                        cancellingBorrowingId === original.borrowingId;
                      return (
                        <AlertDialog>
                          <AlertDialogTrigger
                            render={
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={(e) => e.stopPropagation()}
                                disabled={cancelMutation.isPending}
                              >
                                {isCancelling
                                  ? "Cancelling..."
                                  : "Cancel Request"}
                              </Button>
                            }
                          />
                          <AlertDialogContent
                            onClick={(e) => e.stopPropagation()}
                          >
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Cancel Borrowing Request
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to cancel your request for
                                &ldquo;
                                {original.title}&rdquo;? The reserved copy will
                                immediately be made available to other patrons.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>
                                Keep Request
                              </AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() =>
                                  cancelMutation.mutate(original.borrowingId)
                                }
                                disabled={cancelMutation.isPending}
                              >
                                {isCancelling
                                  ? "Cancelling..."
                                  : "Yes, Cancel Request"}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      );
                    }

                    if (original.status === BorrowingStatus.Borrowed) {
                      const isOverdue = original.dueDate
                        ? new Date(original.dueDate) < new Date()
                        : false;

                      if (isOverdue) {
                        return (
                          <Badge variant="destructive" className="text-xs">
                            Overdue
                          </Badge>
                        );
                      }

                      if ((original.renewalCount ?? 0) >= 1) {
                        return (
                          <Badge
                            variant="outline"
                            className="text-xs text-muted-foreground border-border/60"
                          >
                            Renewed (1/1)
                          </Badge>
                        );
                      }

                      const isRenewing =
                        renewMutation.isPending &&
                        renewingBorrowingId === original.borrowingId;
                      const currentDueDate = original.dueDate
                        ? new Date(original.dueDate)
                        : new Date();
                      const projectedDueDate = new Date(
                        currentDueDate.getTime() + 7 * 24 * 60 * 60 * 1000,
                      );
                      const projectedDueDateStr = formatDate(
                        projectedDueDate.toISOString(),
                      );

                      return (
                        <AlertDialog>
                          <AlertDialogTrigger
                            render={
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                                onClick={(e) => e.stopPropagation()}
                                disabled={renewMutation.isPending}
                              >
                                {isRenewing ? "Renewing..." : "Renew (+7 days)"}
                              </Button>
                            }
                          />
                          <AlertDialogContent
                            onClick={(e) => e.stopPropagation()}
                          >
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Extend Loan Period
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Extend your loan for &ldquo;{original.title}
                                &rdquo; by 7 days. Your new due date will be{" "}
                                <strong className="text-foreground">
                                  {projectedDueDateStr}
                                </strong>
                                . Note that each loan may only be renewed once.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  renewMutation.mutate(original.borrowingId)
                                }
                                disabled={renewMutation.isPending}
                              >
                                {isRenewing ? "Renewing..." : "Confirm Renewal"}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      );
                    }

                    return (
                      <span className="text-xs text-muted-foreground">—</span>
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
