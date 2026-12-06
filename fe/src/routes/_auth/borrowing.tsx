import { BookTable } from "#/components/book-table.tsx";
import { Badge } from "#/components/ui/badge.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { BorrowingStatus, type BorrowedBook } from "#/data.ts";
import { userBorrowedBookListOptions } from "#/lib/query.ts";
import { formatDate } from "#/lib/utils.ts";
import { useSession } from "@hono/auth-js/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type PaginationState, type SortingState } from "@tanstack/react-table";
import { useDeferredValue, useState } from "react";

export const Route = createFileRoute("/_auth/borrowing")({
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
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [globalFilter, setGlobalFilter] = useState("");
  const deferredFilter = useDeferredValue(globalFilter);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 5,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const { data, isPending, isFetching, isPlaceholderData, error } = useQuery({
    ...userBorrowedBookListOptions(userId ?? "", {
      searchString: deferredFilter,
      pagination,
      sorting,
    }),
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
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-72 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-destructive">
        Error occurred while loading borrowed books.
      </div>
    );
  }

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
            value={globalFilter ?? ""}
            onChange={(e) => {
              setGlobalFilter(e.target.value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            placeholder="Search borrowed books..."
            className="max-w-sm"
          />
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
              ]}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
