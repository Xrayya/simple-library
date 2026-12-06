import { BookTable } from "#/components/book-table.tsx";
import { BorrowingStatus, type BorrowedBook } from "#/data.ts";
import { userBorrowedBookListOptions } from "#/lib/query.ts";
import { Input } from "@base-ui/react";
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
        <span className="inline-flex items-center rounded-md bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-500 ring-1 ring-amber-500/20 ring-inset">
          Requested
        </span>
      );
    case BorrowingStatus.ReadyToPickUp:
      return (
        <span className="inline-flex items-center rounded-md bg-blue-500/10 px-2 py-1 text-xs font-medium text-blue-500 ring-1 ring-blue-500/20 ring-inset">
          Ready to Pick Up
        </span>
      );
    case BorrowingStatus.Borrowed:
      return (
        <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-500 ring-1 ring-emerald-500/20 ring-inset">
          Borrowed
        </span>
      );
    case BorrowingStatus.Returned:
      return (
        <span className="inline-flex items-center rounded-md bg-zinc-500/10 px-2 py-1 text-xs font-medium text-zinc-400 ring-1 ring-zinc-500/20 ring-inset">
          Returned
        </span>
      );
    case BorrowingStatus.Overdue:
      return (
        <span className="inline-flex items-center rounded-md bg-rose-500/10 px-2 py-1 text-xs font-medium text-rose-500 ring-1 ring-rose-500/20 ring-inset">
          Overdue
        </span>
      );
    case BorrowingStatus.Rejected:
      return (
        <span className="inline-flex items-center rounded-md bg-red-500/10 px-2 py-1 text-xs font-medium text-red-500 ring-1 ring-red-500/20 ring-inset">
          Rejected
        </span>
      );
    default:
      return <span className="text-xs text-muted-foreground">-</span>;
  }
}

const currentUserId = "u101";

function RouteComponent() {
  const [globalFilter, setGlobalFilter] = useState("");
  const deferredFilter = useDeferredValue(globalFilter);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 5,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const { data, isPending, isFetching, isPlaceholderData, error } = useQuery(
    userBorrowedBookListOptions(currentUserId, {
      searchString: deferredFilter,
      pagination,
      sorting,
    }),
  );

  // Initial loading only
  if (isPending && !data) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error occurred...</div>;
  }

  return (
    <div className="flex flex-col gap-10 p-8">
      <section>
        <h3 className="mb-4 text-lg font-semibold">Borrowing</h3>
        <div className="space-y-4">
          <Input
            value={globalFilter ?? ""}
            onChange={(e) => {
              setGlobalFilter(e.target.value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            placeholder="Search books..."
            className="max-w-sm rounded-md border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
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
                  cell: (info) => {
                    const book = info.row.original as BorrowedBook;
                    return <StatusCell status={book.status} />;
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
