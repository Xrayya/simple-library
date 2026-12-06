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
import type { PaginationState, SortingState } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { useDeferredValue, useState } from "react";

export const Route = createFileRoute("/_auth/admin/borrowings")({
  component: RouteComponent,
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
            className="h-7 text-xs border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400"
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
            className="h-7 text-xs border-red-500/30 text-red-500 hover:bg-red-500/10 hover:text-red-400"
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

  const toggleSort = (columnId: string) => {
    setSorting((current) => {
      const existing = current.find((s) => s.id === columnId);
      if (!existing) {
        return [{ id: columnId, desc: false }];
      }
      if (!existing.desc) {
        return [{ id: columnId, desc: true }];
      }
      return [];
    });
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const getSortIcon = (columnId: string) => {
    const existing = sorting.find((s) => s.id === columnId);
    if (!existing) return <ArrowUpDown className="ml-1 size-3.5" />;
    return existing.desc ? (
      <ArrowDown className="ml-1 size-3.5" />
    ) : (
      <ArrowUp className="ml-1 size-3.5" />
    );
  };

  if (isPending && !data) {
    return <div className="p-8">Loading borrowings...</div>;
  }

  if (error) {
    return <div className="p-8">Error loading borrowings.</div>;
  }

  const borrowings = data?.borrowings ?? [];
  const totalCount = data?.totalCount ?? 0;
  const pageCount = Math.ceil(totalCount / pagination.pageSize);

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
                  <TableRow>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8 text-xs font-semibold"
                        onClick={() => toggleSort("bookTitle")}
                      >
                        Book
                        {getSortIcon("bookTitle")}
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8 text-xs font-semibold"
                        onClick={() => toggleSort("userName")}
                      >
                        Borrower
                        {getSortIcon("userName")}
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8 text-xs font-semibold"
                        onClick={() => toggleSort("requestDate")}
                      >
                        Requested Date
                        {getSortIcon("requestDate")}
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8 text-xs font-semibold"
                        onClick={() => toggleSort("dueDate")}
                      >
                        Due Date
                        {getSortIcon("dueDate")}
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8 text-xs font-semibold"
                        onClick={() => toggleSort("status")}
                      >
                        Status
                        {getSortIcon("status")}
                      </Button>
                    </TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {borrowings.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center">
                        No borrowings found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    borrowings.map((borrowing) => (
                      <TableRow key={borrowing.id}>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {borrowing.bookTitle}
                            </span>
                            {borrowing.bookPublisher && (
                              <span className="text-xs text-muted-foreground">
                                {borrowing.bookPublisher}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <Link
                              to="/admin/users"
                              className="font-medium text-foreground hover:underline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {borrowing.userName}
                            </Link>
                            <span className="text-xs text-muted-foreground">
                              {borrowing.userEmail}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {borrowing.requestDate}
                        </TableCell>
                        <TableCell className="text-sm">
                          {borrowing.dueDate ? (
                            <span
                              className={
                                borrowing.status === BorrowingStatus.Overdue
                                  ? "font-medium text-rose-500"
                                  : ""
                              }
                            >
                              {borrowing.dueDate}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={borrowing.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <ActionButtons
                            borrowing={borrowing}
                            onUpdateStatus={(id, status) =>
                              mutation.mutate({ id, status })
                            }
                            isPending={mutation.isPending}
                          />
                        </TableCell>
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
                  value={`${pagination.pageSize}`}
                  onValueChange={(value) =>
                    setPagination((prev) => ({
                      ...prev,
                      pageIndex: 0,
                      pageSize: Number(value),
                    }))
                  }
                >
                  <SelectTrigger size="sm" className="w-18">
                    <SelectValue placeholder={`${pagination.pageSize}`} />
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
                Page {pagination.pageIndex + 1} of {Math.max(1, pageCount)}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="hidden size-8 lg:flex"
                  onClick={() =>
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }))
                  }
                  disabled={pagination.pageIndex === 0}
                >
                  <span className="sr-only">Go to first page</span>
                  <ChevronsLeft className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  onClick={() =>
                    setPagination((prev) => ({
                      ...prev,
                      pageIndex: Math.max(0, prev.pageIndex - 1),
                    }))
                  }
                  disabled={pagination.pageIndex === 0}
                >
                  <span className="sr-only">Go to previous page</span>
                  <ChevronLeft className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  onClick={() =>
                    setPagination((prev) => ({
                      ...prev,
                      pageIndex: prev.pageIndex + 1,
                    }))
                  }
                  disabled={pagination.pageIndex >= pageCount - 1}
                >
                  <span className="sr-only">Go to next page</span>
                  <ChevronRight className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="hidden size-8 lg:flex"
                  onClick={() =>
                    setPagination((prev) => ({
                      ...prev,
                      pageIndex: Math.max(0, pageCount - 1),
                    }))
                  }
                  disabled={pagination.pageIndex >= pageCount - 1}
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
