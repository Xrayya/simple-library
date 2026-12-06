import { Button } from "#/components/ui/button.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select.tsx";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#/components/ui/table.tsx";
import {
  BorrowingStatus,
  updateBorrowingStatus,
  type AdminBorrowing,
} from "#/data.ts";
import { adminBorrowingListOptions } from "#/lib/query.ts";
import { Input } from "@base-ui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";

export const Route = createFileRoute("/_auth/admin/borrowings")({
  component: RouteComponent,
});

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  globalFilteringFeature,
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

function StatusBadge({ status }: { status: BorrowingStatus }) {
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

function ActionButtons({
  borrowing,
  onUpdateStatus,
  isPending,
}: {
  borrowing: AdminBorrowing;
  onUpdateStatus: (id: string, status: BorrowingStatus) => void;
  isPending: boolean;
}) {
  switch (borrowing.status) {
    case BorrowingStatus.Requested:
      return (
        <div
          className="flex items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            size="sm"
            variant="outline"
            className="h-7 border-emerald-500/30 text-xs text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400"
            disabled={isPending}
            onClick={() =>
              onUpdateStatus(borrowing.id, BorrowingStatus.ReadyToPickUp)
            }
          >
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 border-red-500/30 text-xs text-red-500 hover:bg-red-500/10 hover:text-red-400"
            disabled={isPending}
            onClick={() =>
              onUpdateStatus(borrowing.id, BorrowingStatus.Rejected)
            }
          >
            Reject
          </Button>
        </div>
      );
    case BorrowingStatus.ReadyToPickUp:
      return (
        <div onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            disabled={isPending}
            onClick={() =>
              onUpdateStatus(borrowing.id, BorrowingStatus.Borrowed)
            }
          >
            Mark Picked Up
          </Button>
        </div>
      );
    case BorrowingStatus.Borrowed:
    case BorrowingStatus.Overdue:
      return (
        <div onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            disabled={isPending}
            onClick={() =>
              onUpdateStatus(borrowing.id, BorrowingStatus.Returned)
            }
          >
            Mark Returned
          </Button>
        </div>
      );
    case BorrowingStatus.Returned:
    case BorrowingStatus.Rejected:
    default:
      return <span className="text-xs text-muted-foreground">-</span>;
  }
}

function RouteComponent() {
  const queryClient = useQueryClient();
  const [globalFilter, setGlobalFilter] = useState("");
  const deferredFilter = useDeferredValue(globalFilter);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const { data, isPending, isFetching, isPlaceholderData, error } = useQuery(
    adminBorrowingListOptions({
      searchString: deferredFilter,
      pagination,
      sorting,
    }),
  );

  const mutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: BorrowingStatus;
    }) => {
      return updateBorrowingStatus(id, status);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-borrowings"] });
      queryClient.invalidateQueries({ queryKey: ["borrowed-books"] });
    },
  });

  const columns: Array<ColumnDef<typeof features, AdminBorrowing>> = useMemo(
    () => [
      {
        accessorKey: "bookTitle",
        header: "Book",
        cell: (info) => (
          <div className="flex flex-col">
            <span className="font-medium">{info.row.original.bookTitle}</span>
            {info.row.original.bookPublisher && (
              <span className="text-xs text-muted-foreground">
                {info.row.original.bookPublisher}
              </span>
            )}
          </div>
        ),
      },
      {
        accessorKey: "userName",
        header: "Borrower",
        cell: (info) => (
          <div className="flex flex-col">
            <Link
              to="/admin/users"
              className="font-medium text-foreground hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {info.row.original.userName}
            </Link>
            <span className="text-xs text-muted-foreground">
              {info.row.original.userEmail}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "requestDate",
        header: "Requested Date",
      },
      {
        accessorKey: "dueDate",
        header: "Due Date",
        cell: (info) => {
          const dueDate = info.row.original.dueDate;
          if (!dueDate) {
            return <span className="text-muted-foreground">-</span>;
          }
          const isOverdue =
            info.row.original.status === BorrowingStatus.Overdue;
          return (
            <span className={isOverdue ? "font-medium text-rose-500" : ""}>
              {dueDate}
            </span>
          );
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: (info) => <StatusBadge status={info.row.original.status} />,
      },
      {
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        enableSorting: false,
        cell: (info) => (
          <div className="flex justify-end">
            <ActionButtons
              borrowing={info.row.original}
              onUpdateStatus={(id, status) => mutation.mutate({ id, status })}
              isPending={mutation.isPending}
            />
          </div>
        ),
      },
    ],
    [mutation],
  );

  const table = useTable(
    {
      key: "admin-borrowings-table",
      features,
      columns,
      data: data?.borrowings || [],
      rowCount: data?.totalCount ?? 0,
      state: { sorting, globalFilter, pagination },
      onSortingChange: (updater) => {
        setSorting(updater);
        setPagination((previous) => ({ ...previous, pageIndex: 0 }));
      },
      onGlobalFilterChange: (updater) => {
        setGlobalFilter(updater);
        setPagination((previous) => ({ ...previous, pageIndex: 0 }));
      },
      onPaginationChange: setPagination,
      manualFiltering: true,
      manualSorting: true,
      manualPagination: true,
    },
    (state) => state,
  );

  if (isPending && !data) {
    return <div className="p-8">Loading borrowings...</div>;
  }

  if (error) {
    return <div className="p-8">Error loading borrowings.</div>;
  }

  return (
    <div className="flex flex-col gap-10 p-8">
      <section>
        <div className="mb-4 flex flex-col gap-1">
          <h3 className="text-lg font-semibold">Admin Borrowing Management</h3>
          <p className="text-sm text-muted-foreground">
            Review borrowing requests, manage book pickups, and record returns.
          </p>
        </div>

        <div className="space-y-4">
          <Input
            value={globalFilter}
            onChange={(e) => {
              setGlobalFilter(e.target.value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            placeholder="Search by book title or user..."
            className="max-w-sm rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          />

          <div
            className={
              isFetching || isPlaceholderData
                ? "opacity-60 transition-opacity"
                : "transition-opacity"
            }
          >
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => {
                        const sorted = header.column.getIsSorted();
                        const Icon =
                          sorted === "asc"
                            ? ArrowUp
                            : sorted === "desc"
                              ? ArrowDown
                              : ArrowUpDown;

                        return (
                          <TableHead key={header.id}>
                            {header.isPlaceholder ? null : header.column.getCanSort() ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="-ml-3 h-8 text-xs font-semibold data-[state=open]:bg-accent"
                                onClick={header.column.getToggleSortingHandler()}
                              >
                                <table.FlexRender header={header} />
                                <Icon className="ml-1 size-3.5" />
                              </Button>
                            ) : (
                              <span className="text-xs font-semibold">
                                <table.FlexRender header={header} />
                              </span>
                            )}
                          </TableHead>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length}
                        className="h-24 text-center"
                      >
                        No borrowings found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <TableRow key={row.id}>
                        {row.getAllCells().map((cell) => (
                          <TableCell key={cell.id}>
                            <table.FlexRender cell={cell} />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination controls */}
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">Rows per page</p>
                <Select
                  value={`${table.state.pagination.pageSize}`}
                  onValueChange={(value) => table.setPageSize(Number(value))}
                >
                  <SelectTrigger size="sm" className="w-18">
                    <SelectValue
                      placeholder={`${table.state.pagination.pageSize}`}
                    />
                  </SelectTrigger>
                  <SelectContent side="top">
                    {[5, 10, 20, 50].map((pageSize) => (
                      <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex w-28 items-center justify-center text-sm font-medium">
                Page {table.state.pagination.pageIndex + 1} of{" "}
                {Math.max(1, table.getPageCount())}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="hidden size-8 lg:flex"
                  onClick={() => table.firstPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  <span className="sr-only">Go to first page</span>
                  <ChevronsLeft className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  <span className="sr-only">Go to previous page</span>
                  <ChevronLeft className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                >
                  <span className="sr-only">Go to next page</span>
                  <ChevronRight className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="hidden size-8 lg:flex"
                  onClick={() => table.lastPage()}
                  disabled={!table.getCanLastPage()}
                >
                  <span className="sr-only">Go to last page</span>
                  <ChevronsRight className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
