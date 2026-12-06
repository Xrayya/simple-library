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
import type { Book } from "#/data.ts";
import { bookListOptions } from "#/lib/query.ts";
import { Input } from "@base-ui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type PaginationState, type SortingState } from "@tanstack/react-table";
import { useDeferredValue, useState } from "react";

export const Route = createFileRoute("/_auth/borrowing")({
  component: RouteComponent,
});

function ActionCell({
  bookId,
  bookTitle,
}: {
  bookId: Book["id"];
  bookTitle: Book["title"];
}) {
  const mutation = useMutation({
    mutationFn: async (bookId: string) => {
      // const url = new URL(`/api/borrowing/${bookId}`, window.location.origin);

      // const response = await authFetch(url, {
      //   method: "POST",
      // });

      // if (!response.ok) {
      //   const payload = await response.json();
      //   throw new Error(
      //     payload?.error?.message || "An error occurred while borrowing the book",
      //     { cause: payload?.error?.name },
      //   );
      // }

      // return await response.json();

      console.log(`API request triggered for borrowing book ID: ${bookId}`);
      return { message: "Mock success" };
    },
  });

  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => e.stopPropagation()}
          >
            Borrow
          </Button>
        }
      />
      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Borrowing</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to borrow &ldquo;{bookTitle}&rdquo;?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => mutation.mutate(bookId)}>
            Confirm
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

  // TODO: start simple usequery book
  const { data, isPending, isFetching, isPlaceholderData, error } = useQuery(
    bookListOptions({
      searchString: deferredFilter,
      pagination,
      sorting,
    }),
  );

  // Initial loading only
  if (isPending && !data) {
    return <div>Loading...</div>;
  }

  // TODO: complete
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
                  id: "actions",
                  header: "Actions",
                  cell: (info) => (
                    <ActionCell
                      bookId={info.row.original.id}
                      bookTitle={info.row.original.title}
                    />
                  ),
                },
              ]}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
