import { AdminBorrowingTable } from "#/components/admin-borrowing-table.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { BorrowingStatus } from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import { adminBorrowingListOptions } from "#/lib/query.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { PaginationState, SortingState } from "@tanstack/react-table";
import { useDeferredValue, useState } from "react";

export const Route = createFileRoute("/_auth/dashboard/admin/borrowings")({
  component: RouteComponent,
});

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
      const res = await backend.borrowings[":borrowingId"].status.$patch({
        param: { borrowingId: id },
        json: { status },
      });
      if (!res.ok) {
        const err = (await res
          .json()
          .catch(() => ({ message: "Failed to update borrowing status" }))) as {
          message?: string;
        };
        throw new Error(err.message || "Failed to update borrowing status");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-borrowings"] });
      queryClient.invalidateQueries({ queryKey: ["borrowed-books"] });
    },
  });

  if (isPending && !data) {
    return (
      <div className="flex flex-col gap-6 p-8">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-destructive">Error loading borrowings.</div>
    );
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
            className="max-w-sm"
          />

          <div
            className={
              isFetching || isPlaceholderData
                ? "opacity-60 transition-opacity"
                : "transition-opacity"
            }
          >
            <AdminBorrowingTable
              borrowings={data?.borrowings}
              totalCount={data?.totalCount}
              globalFilter={globalFilter}
              onGlobalFilterChange={setGlobalFilter}
              pagination={pagination}
              onPaginationChange={setPagination}
              sorting={sorting}
              onSortingChange={setSorting}
              onUpdateStatus={(id, status) => mutation.mutate({ id, status })}
              isUpdatingStatus={mutation.isPending}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
