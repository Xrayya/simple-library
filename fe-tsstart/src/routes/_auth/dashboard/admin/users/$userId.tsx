import { AdminBorrowingTable } from "#/components/admin-borrowing-table.tsx";
import { Avatar, AvatarFallback } from "#/components/ui/avatar.tsx";
import { Badge } from "#/components/ui/badge.tsx";
import { Card, CardContent } from "#/components/ui/card.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { BorrowingStatus, UserRole } from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import {
  adminBorrowingListOptions,
  adminUserDetailOptions,
} from "#/lib/query.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { PaginationState, SortingState } from "@tanstack/react-table";
import { ArrowLeft, Mail, Shield, User as UserIcon } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Route as adminBorrowingsRoute } from "#/routes/_auth/dashboard/admin/borrowings.tsx";

export const Route = createFileRoute("/_auth/dashboard/admin/users/$userId")({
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

  if (isUserPending && !user) {
    return (
      <div className="flex flex-col gap-6 p-8">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col gap-4 p-8">
        <Link
          to={adminBorrowingsRoute.to}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to Borrowings
        </Link>
        <p className="text-muted-foreground">User not found.</p>
      </div>
    );
  }

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex flex-col gap-8 p-8">
      <div>
        <Link
          to={adminBorrowingsRoute.to}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to Borrowings
        </Link>
      </div>

      {/* User Information Card */}
      <Card>
        <CardContent className="flex items-center gap-5 p-6">
          <Avatar className="size-14 text-base font-semibold">
            <AvatarFallback className="bg-primary/10 text-primary">
              {initials || <UserIcon className="size-6" />}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-semibold tracking-tight">
                {user.name}
              </h2>
              <Badge
                variant={user.role === UserRole.Admin ? "secondary" : "outline"}
                className="flex items-center gap-1 text-xs"
              >
                <Shield className="size-3" />
                {user.role === UserRole.Admin ? "Admin" : "Member"}
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="size-3.5" />
              <span>{user.email}</span>
              <span className="text-xs text-muted-foreground/60">
                (ID: {user.id})
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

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
          className="max-w-sm"
        />

        <div
          className={
            isFetching || isPlaceholderData
              ? "opacity-60 transition-opacity"
              : "transition-opacity"
          }
        >
          {isBorrowingsPending && !borrowingsData ? (
            <Skeleton className="h-64 w-full rounded-md" />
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
