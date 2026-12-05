import { mockBooks, type Book } from "#/data.ts";
import { queryOptions } from "@tanstack/react-query";
import type { PaginationState, SortingState } from "@tanstack/react-table";

type BookFilter = {
  searchString: string;
  pagination: PaginationState;
  sorting: SortingState;
};

export function bookListOptions(filter?: BookFilter) {
  return queryOptions({
    queryKey: ["books", filter] as const,
    queryFn: async (): Promise<{ books: Book[]; totalBookCount: number }> => {
      return {
        books: mockBooks,
        totalBookCount: mockBooks.length,
      };

      // const url = new URL("/api/books", window.location.origin);
      //
      // if (filter) {
      //   Object.entries(filter).forEach(([key, value]) => {
      //     if (value !== undefined && value !== null) {
      //       url.searchParams.set(key, value.toString());
      //     }
      //   });
      // }
      //
      // const response = await authFetch(url);
      //
      // if (!response.ok) {
      //   const payload = await response.json();
      //   throw new Error(
      //     payload?.error?.message || "An error occurred while fetching data",
      //     { cause: payload?.error?.name },
      //   );
      // }
      //
      // const payload = await response.json();
      // return {
      //   books: payload.books,
      //   totalBookCount: payload.meta.totalBookCount,
      // };
    },
  });
}
