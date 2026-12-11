import { Avatar, AvatarFallback } from "#/components/ui/avatar.tsx";
import { Badge } from "#/components/ui/badge.tsx";
import { Button, buttonVariants } from "#/components/ui/button.tsx";
import { Card, CardContent, CardHeader } from "#/components/ui/card.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog.tsx";
import { Input } from "#/components/ui/input.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#/components/ui/table.tsx";
import { toast } from "#/components/ui/toast.tsx";
import { UserRole, type AdminUser } from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import { adminUserListOptions } from "#/lib/query.ts";
import { Route as adminUserDetailRoute } from "#/routes/_auth/dashboard/admin/users/$userId.tsx";
import { useSession } from "@hono/auth-js/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { PaginationState, SortingState } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  Shield,
  Trash2,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useDeferredValue, useState } from "react";

export const Route = createFileRoute("/_auth/dashboard/admin/users/")({
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const currentUserId = (session?.user as { id?: string } | undefined)?.id;

  const [searchString, setSearchString] = useState("");
  const deferredSearch = useDeferredValue(searchString);
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: "name", desc: false },
  ]);

  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);

  const selectedRole =
    roleFilter === "member"
      ? UserRole.User
      : roleFilter === "admin"
        ? UserRole.Admin
        : undefined;

  const { data, isPending, isFetching, isPlaceholderData } = useQuery(
    adminUserListOptions({
      searchString: deferredSearch,
      role: selectedRole,
      pagination,
      sorting,
    }),
  );

  const deleteMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await backend.users[":userId"].$delete({
        param: { userId },
      });

      if (!res.ok) {
        const payload = (await res.json()) as {
          error?: { message?: string };
        };
        throw new Error(payload?.error?.message || "Failed to delete user");
      }

      return res.json();
    },
    onSuccess: () => {
      toast.add({
        type: "success",
        description: "User deleted successfully",
      });
      setUserToDelete(null);
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err: Error) => {
      toast.add({
        type: "error",
        description: err.message || "Failed to delete user",
      });
    },
  });

  const users = data?.users ?? [];
  const totalCount = data?.totalCount ?? 0;
  const pageCount = Math.ceil(totalCount / pagination.pageSize);

  const handleSort = (field: "name" | "email" | "role") => {
    setSorting((prev) => {
      const current = prev.find((s) => s.id === field);
      if (!current) {
        return [{ id: field, desc: false }];
      }
      if (!current.desc) {
        return [{ id: field, desc: true }];
      }
      return [{ id: field, desc: false }];
    });
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const currentSort = sorting[0];

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Users Directory</h1>
        <p className="text-sm text-muted-foreground">
          View registered library patrons, administrators, and monitor active
          borrowing status.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2">
              <div className="relative max-w-sm flex-1">
                <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchString}
                  onChange={(e) => {
                    setSearchString(e.target.value);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                  className="pl-9"
                />
              </div>

              <Select
                value={roleFilter}
                onValueChange={(val) => {
                  setRoleFilter(val ?? "all");
                  setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                }}
              >
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="member">Members Only</SelectItem>
                  <SelectItem value="admin">Admins Only</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="size-4" />
              <span>
                {totalCount} registered user{totalCount === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div
            className={`rounded-md border transition-opacity duration-200 ${
              isFetching && isPlaceholderData ? "opacity-60" : "opacity-100"
            }`}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => handleSort("name")}
                    >
                      User
                      {currentSort?.id === "name" ? (
                        currentSort.desc ? (
                          <ArrowDown className="ml-1 size-3.5" />
                        ) : (
                          <ArrowUp className="ml-1 size-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="ml-1 size-3.5" />
                      )}
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => handleSort("email")}
                    >
                      Email
                      {currentSort?.id === "email" ? (
                        currentSort.desc ? (
                          <ArrowDown className="ml-1 size-3.5" />
                        ) : (
                          <ArrowUp className="ml-1 size-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="ml-1 size-3.5" />
                      )}
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-3 h-8"
                      onClick={() => handleSort("role")}
                    >
                      Role
                      {currentSort?.id === "role" ? (
                        currentSort.desc ? (
                          <ArrowDown className="ml-1 size-3.5" />
                        ) : (
                          <ArrowUp className="ml-1 size-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="ml-1 size-3.5" />
                      )}
                    </Button>
                  </TableHead>
                  <TableHead>Active Loans</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isPending && !data ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Skeleton className="size-8 rounded-full" />
                          <Skeleton className="h-4 w-32" />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-40" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-5 w-20 rounded-full" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-5 w-16 rounded-full" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="ml-auto h-8 w-24" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-24 text-center text-muted-foreground"
                    >
                      No users found.
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user) => {
                    const isSelf = user.id === currentUserId;
                    const initials = (user.name || "U")
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();

                    return (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-8">
                              <AvatarFallback className="text-xs">
                                {initials}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-foreground">
                              {user.name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {user.email}
                        </TableCell>
                        <TableCell>
                          {user.role === UserRole.Admin ? (
                            <Badge
                              variant="outline"
                              className="border-primary/40 bg-primary/10 text-primary"
                            >
                              <Shield className="mr-1 size-3" />
                              Librarian
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              <UserIcon className="mr-1 size-3" />
                              Member
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {user.activeLoansCount > 0 ? (
                            <Badge
                              variant="outline"
                              className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            >
                              <BookOpen className="mr-1 size-3" />
                              {user.activeLoansCount} active
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              0 loans
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              to={adminUserDetailRoute.to}
                              params={{ userId: user.id }}
                              className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                              })}
                            >
                              History
                            </Link>

                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              title={
                                isSelf
                                  ? "Cannot delete your own account"
                                  : "Delete user"
                              }
                              disabled={isSelf}
                              onClick={() => setUserToDelete(user)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Controls */}
          <div className="flex flex-col items-center justify-between gap-4 pt-4 sm:flex-row">
            <div className="text-sm text-muted-foreground">
              Showing{" "}
              {totalCount > 0
                ? pagination.pageIndex * pagination.pageSize + 1
                : 0}{" "}
              to{" "}
              {Math.min(
                (pagination.pageIndex + 1) * pagination.pageSize,
                totalCount,
              )}{" "}
              of {totalCount} users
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
                <ChevronLeft className="size-4" />
              </Button>

              <span className="px-2 text-sm font-medium">
                Page {pagination.pageIndex + 1} of {Math.max(1, pageCount)}
              </span>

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
                disabled={pagination.pageIndex + 1 >= pageCount}
              >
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
                disabled={pagination.pageIndex + 1 >= pageCount}
              >
                <ChevronsRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delete User Dialog */}
      <Dialog
        open={Boolean(userToDelete)}
        onOpenChange={(open) => {
          if (!open) setUserToDelete(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User Account</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">
                {userToDelete?.name}
              </span>{" "}
              ({userToDelete?.email})? This action cannot be undone. Users with
              active borrowings cannot be deleted until their books are
              returned.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setUserToDelete(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (userToDelete) {
                  deleteMutation.mutate(userToDelete.id);
                }
              }}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
