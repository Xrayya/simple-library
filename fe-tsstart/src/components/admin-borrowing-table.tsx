import { Badge } from "#/components/ui/badge.tsx";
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
import { BorrowingStatus, type AdminBorrowing } from "#/data.ts";
import { formatDate } from "#/lib/utils.ts";
import { Link } from "@tanstack/react-router";
import { Route as adminBookDetailRoute } from "#/routes/_auth/dashboard/admin/books/$bookId.tsx";
import { Route as adminUserDetailRoute } from "#/routes/_auth/dashboard/admin/users/$userId.tsx";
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
  type OnChangeFn,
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
import { useMemo } from "react";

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

export function StatusBadge({ status }: { status: BorrowingStatus }) {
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

export function ActionButtons({
  borrowing,
  onUpdateStatus,
  isPending,
}: {
  borrowing: AdminBorrowing;
  onUpdateStatus: (id: string, status: BorrowingStatus) => void;
  isPending?: boolean;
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

type AdminBorrowingTableProps = {
  borrowings?: AdminBorrowing[];
  totalCount?: number;
  globalFilter: string;
  onGlobalFilterChange: OnChangeFn<string>;
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  hideBookColumn?: boolean;
  hideUserColumn?: boolean;
  onUpdateStatus: (id: string, status: BorrowingStatus) => void;
  isUpdatingStatus?: boolean;
};

export function AdminBorrowingTable({
  borrowings,
  totalCount = 0,
  globalFilter,
  onGlobalFilterChange,
  pagination,
  onPaginationChange,
  sorting,
  onSortingChange,
  hideBookColumn = false,
  hideUserColumn = false,
  onUpdateStatus,
  isUpdatingStatus = false,
}: AdminBorrowingTableProps) {
  const columns: Array<ColumnDef<typeof features, AdminBorrowing>> =
    useMemo(() => {
      const cols: Array<ColumnDef<typeof features, AdminBorrowing>> = [];

      if (!hideBookColumn) {
        cols.push({
          accessorKey: "bookTitle",
          header: "Book",
          cell: (info) => (
            <div className="flex flex-col">
              <Link
                to={adminBookDetailRoute.to}
                params={{ bookId: info.row.original.bookId }}
                className="font-medium text-foreground hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                {info.row.original.bookTitle}
              </Link>
              {info.row.original.bookPublisher && (
                <span className="text-xs text-muted-foreground">
                  {info.row.original.bookPublisher}
                </span>
              )}
            </div>
          ),
        });
      }

      if (!hideUserColumn) {
        cols.push({
          accessorKey: "userName",
          header: "Borrower",
          cell: (info) => (
            <div className="flex flex-col">
              <Link
                to={adminUserDetailRoute.to}
                params={{ userId: info.row.original.userId }}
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
        });
      }

      cols.push(
        {
          accessorKey: "requestDate",
          header: "Requested Date",
          cell: (info) => formatDate(info.row.original.requestDate),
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
                {formatDate(dueDate)}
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
                onUpdateStatus={onUpdateStatus}
                isPending={isUpdatingStatus}
              />
            </div>
          ),
        },
      );

      return cols;
    }, [hideBookColumn, hideUserColumn, onUpdateStatus, isUpdatingStatus]);

  const table = useTable(
    {
      key: "admin-borrowing-table",
      features,
      columns,
      data: borrowings || [],
      rowCount: totalCount,
      state: { sorting, globalFilter, pagination },
      onSortingChange: (updater) => {
        onSortingChange(updater);
        onPaginationChange((previous) => ({ ...previous, pageIndex: 0 }));
      },
      onGlobalFilterChange: (updater) => {
        onGlobalFilterChange(updater);
        onPaginationChange((previous) => ({ ...previous, pageIndex: 0 }));
      },
      onPaginationChange,
      manualFiltering: true,
      manualSorting: true,
      manualPagination: true,
    },
    (state) => state,
  );

  return (
    <div className="space-y-4">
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
              <SelectValue placeholder={`${table.state.pagination.pageSize}`} />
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
  );
}
