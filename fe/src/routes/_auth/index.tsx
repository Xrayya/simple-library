import { BookTable } from "#/components/book-table.tsx";
import { bookListOptions } from "#/lib/query.ts";
import { Input } from "@base-ui/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type PaginationState, type SortingState } from "@tanstack/react-table";
import { useState } from "react";

export const Route = createFileRoute("/_auth/")({ component: RouteComponent });

function RouteComponent() {
  const [globalFilter, setGlobalFilter] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 5,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  // TODO: start simple usequery book
  const { data, isLoading, error } = useQuery(
    bookListOptions({
      searchString: globalFilter,
      pagination,
      sorting,
    }),
  );

  // TODO: complete
  if (isLoading) {
    return <div>Loading...</div>;
  }

  // TODO: complete
  if (error) {
    return <div>Error occured...</div>;
  }

  return (
    <div className="flex flex-col gap-10 p-8">
      <section>
        <h3 className="mb-4 text-lg font-semibold">Books</h3>
        <div className="space-y-4">
          <Input
            value={globalFilter ?? ""}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search books..."
            className="max-w-sm rounded-md border border-input bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          />
          <BookTable
            books={data?.books}
            totalBookCount={data?.totalBookCount}
            globalFilter={globalFilter}
            onGlobalFilterChange={setGlobalFilter}
            pagination={pagination}
            onPaginationChange={setPagination}
            sorting={sorting}
            onSortingChange={setSorting}
          />
        </div>
      </section>
    </div>
  );
}
