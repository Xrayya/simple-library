import { BookTable } from "#/components/book-table.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "#/components/ui/alert-dialog.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
  borrowBook,
  BorrowingStatus,
  type Book,
  type Borrowing,
} from "#/data.ts";
import { bookListOptions, userActiveBorrowingsOptions } from "#/lib/query.ts";
import { Input } from "@base-ui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type PaginationState, type SortingState } from "@tanstack/react-table";
import { useDeferredValue, useState } from "react";

export const Route = createFileRoute("/_auth/")({ component: RouteComponent });

const CURRENT_USER_ID = "u101";

function ActionCell({
  book,
  activeBorrowing,
}: {
  book: Book;
  activeBorrowing?: Borrowing;
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (bookId: string) => {
      return borrowBook(CURRENT_USER_ID, bookId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["user-active-borrowings"] });
      queryClient.invalidateQueries({ queryKey: ["borrowed-books"] });
      queryClient.invalidateQueries({ queryKey: ["admin-borrowings"] });
    },
  });

  // If user already has an active loan/request for this book
  if (activeBorrowing) {
    switch (activeBorrowing.status) {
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
      case BorrowingStatus.Overdue:
        return (
          <span className="inline-flex items-center rounded-md bg-rose-500/10 px-2 py-1 text-xs font-medium text-rose-500 ring-1 ring-rose-500/20 ring-inset">
            Overdue
          </span>
        );
      default:
        break;
    }
  }

  // If book has no copies left
  if (book.availableCopies <= 0) {
    return (
      <span className="inline-flex items-center rounded-md bg-zinc-500/10 px-2 py-1 text-xs font-medium text-zinc-400 ring-1 ring-zinc-500/20 ring-inset">
        Out of Stock
      </span>
    );
  }

  // Otherwise, allow borrowing
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => e.stopPropagation()}
            disabled={mutation.isPending}
          >
            Borrow
          </Button>
        }
      />
      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Borrowing</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to borrow &ldquo;{book.title}&rdquo;?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => mutation.mutate(book.id)}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Borrowing..." : "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RouteComponent() {
  const [globalFilter, setGlobalFilter] = useState("");
  const deferredFilter = useDeferredValue(globalFilter);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 5,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const { data, isPending, isFetching, isPlaceholderData, error } = useQuery(
    bookListOptions({
      searchString: deferredFilter,
      pagination,
      sorting,
    }),
  );

  const { data: activeBorrowings } = useQuery(
    userActiveBorrowingsOptions(CURRENT_USER_ID),
  );

  // Initial loading only
  if (isPending && !data) {
    return <div className="p-8">Loading books...</div>;
  }

  if (error) {
    return <div className="p-8">Error occurred loading books...</div>;
  }

  return (
    <div className="flex flex-col gap-10 p-8">
      <section>
        <h3 className="mb-4 text-lg font-semibold">Books</h3>
        <div className="space-y-4">
          <Input
            value={globalFilter ?? ""}
            onChange={(e) => {
              setGlobalFilter(e.target.value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            placeholder="Search books..."
            className="max-w-sm rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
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
                  id: "actions",
                  header: "Actions",
                  cell: (info) => {
                    const activeBorrowing = activeBorrowings?.find(
                      (b) => b.bookId === info.row.original.id,
                    );
                    return (
                      <ActionCell
                        book={info.row.original}
                        activeBorrowing={activeBorrowing}
                      />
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
