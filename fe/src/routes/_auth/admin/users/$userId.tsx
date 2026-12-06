import { AdminBorrowingTable } from "#/components/admin-borrowing-table.tsx";
import { BorrowingStatus, updateBorrowingStatus, UserRole } from "#/data.ts";
import {
  adminBorrowingListOptions,
  adminUserDetailOptions,
} from "#/lib/query.ts";
import { Input } from "@base-ui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { PaginationState, SortingState } from "@tanstack/react-table";
import { ArrowLeft, Mail, Shield, User as UserIcon } from "lucide-react";
import { useDeferredValue, useState } from "react";

export const Route = createFileRoute("/_auth/admin/users/$userId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { userId } = Route.useParams();
  const queryClient = useQueryClient();

  const [globalFilter, setGlobalFilter] = useState("");
  const deferredFilter = useDeferredValue(globalFilter);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const { data: user, isPending: isUserPending } = useQuery(
    adminUserDetailOptions(userId),
  );

  const {
    data: borrowingsData,
    isPending: isBorrowingsPending,
    isFetching,
    isPlaceholderData,
  } = useQuery(
    adminBorrowingListOptions({
      userId,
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

  if (isUserPending && !user) {
    return <div className="p-8">Loading user details...</div>;
  }

  if (!user) {
    return (
      <div className="flex flex-col gap-4 p-8">
        <Link
          to="/admin/borrowings"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to Borrowings
        </Link>
        <p className="text-muted-foreground">User not found.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 p-8">
      <div>
        <Link
          to="/admin/borrowings"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to Borrowings
        </Link>
      </div>

      {/* User Information Card */}
      <section className="rounded-lg border bg-card p-6 shadow-xs">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserIcon className="size-7" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-semibold tracking-tight">
                  {user.name}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                    user.role === UserRole.Admin
                      ? "bg-purple-500/10 text-purple-400 ring-purple-500/20"
                      : "bg-blue-500/10 text-blue-400 ring-blue-500/20"
                  }`}
                >
                  <Shield className="size-3" />
                  {user.role === UserRole.Admin ? "Admin" : "Member"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="size-3.5" />
                <span>{user.email}</span>
                <span className="text-xs text-muted-foreground/60">
                  (ID: {user.id})
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Borrowing History */}
      <section className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold">Borrowing History</h3>
          <p className="text-sm text-muted-foreground">
            Complete record of books requested and borrowed by {user.name}.
          </p>
        </div>

        <Input
          value={globalFilter}
          onChange={(e) => {
            setGlobalFilter(e.target.value);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
          }}
          placeholder="Search borrowed books..."
          className="max-w-sm rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
        />

        <div
          className={
            isFetching || isPlaceholderData
              ? "opacity-60 transition-opacity"
              : "transition-opacity"
          }
        >
          {isBorrowingsPending && !borrowingsData ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Loading borrowing history...
            </div>
          ) : (
            <AdminBorrowingTable
              borrowings={borrowingsData?.borrowings}
              totalCount={borrowingsData?.totalCount}
              globalFilter={globalFilter}
              onGlobalFilterChange={setGlobalFilter}
              pagination={pagination}
              onPaginationChange={setPagination}
              sorting={sorting}
              onSortingChange={setSorting}
              hideUserColumn={true}
              onUpdateStatus={(id, status) => mutation.mutate({ id, status })}
              isUpdatingStatus={mutation.isPending}
            />
          )}
        </div>
      </section>
    </div>
  );
}
