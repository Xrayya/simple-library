import { AdminBorrowingTable } from "#/components/admin-borrowing-table.tsx";
import { BorrowingStatus, updateBorrowingStatus } from "#/data.ts";
import {
  adminBookDetailOptions,
  adminBorrowingListOptions,
} from "#/lib/query.ts";
import { Input } from "@base-ui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { PaginationState, SortingState } from "@tanstack/react-table";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  Layers,
  Tag,
} from "lucide-react";
import { useDeferredValue, useState } from "react";

export const Route = createFileRoute("/_auth/admin/books/$bookId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { bookId } = Route.useParams();
  const queryClient = useQueryClient();

  const [globalFilter, setGlobalFilter] = useState("");
  const deferredFilter = useDeferredValue(globalFilter);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const { data: book, isPending: isBookPending } = useQuery(
    adminBookDetailOptions(bookId),
  );

  const {
    data: borrowingsData,
    isPending: isBorrowingsPending,
    isFetching,
    isPlaceholderData,
  } = useQuery(
    adminBorrowingListOptions({
      bookId,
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
      queryClient.invalidateQueries({ queryKey: ["admin-book", bookId] });
    },
  });

  if (isBookPending && !book) {
    return <div className="p-8">Loading book details...</div>;
  }

  if (!book) {
    return (
      <div className="flex flex-col gap-4 p-8">
        <Link
          to="/admin/borrowings"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to Borrowings
        </Link>
        <p className="text-muted-foreground">Book not found.</p>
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

      {/* Book Information Card */}
      <section className="rounded-lg border bg-card p-6 shadow-xs">
        <div className="flex flex-col gap-6 sm:flex-row">
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              className="h-48 w-32 shrink-0 rounded-md object-cover shadow-md"
            />
          ) : (
            <div className="flex h-48 w-32 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <BookOpen className="size-10" />
            </div>
          )}

          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold tracking-tight">
                  {book.title}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                  <Tag className="size-3" />
                  {book.categoryName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Building2 className="size-3.5" />
                  {book.publisher}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="size-3.5" />
                  {book.year}
                </span>
                <span className="flex items-center gap-1">
                  <Layers className="size-3.5" />
                  Edition {book.edition}
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground">
              {book.description}
            </p>

            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Available copies:</span>
                <span className="font-semibold text-foreground">
                  {book.availableCopies}
                </span>
                <span className="text-muted-foreground">
                  / {book.totalCopies}
                </span>
              </div>
              <div className="text-xs text-muted-foreground/60">
                (Book ID: {book.id})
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
            Complete record of users who requested or borrowed this book.
          </p>
        </div>

        <Input
          value={globalFilter}
          onChange={(e) => {
            setGlobalFilter(e.target.value);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
          }}
          placeholder="Search borrowers by name or email..."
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
              hideBookColumn={true}
              onUpdateStatus={(id, status) => mutation.mutate({ id, status })}
              isUpdatingStatus={mutation.isPending}
            />
          )}
        </div>
      </section>
    </div>
  );
}
