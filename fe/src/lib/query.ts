import {
  getAdminBorrowings,
  getUserActiveBorrowings,
  getUserBorrowedBooks,
  getUserById,
  type AdminBorrowing,
  type AdminBorrowingFilter,
  type Book,
  type BookFilter,
  type BorrowedBook,
  type Borrowing,
  type User,
} from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import { keepPreviousData, queryOptions } from "@tanstack/react-query";

export function bookListOptions(filter?: BookFilter) {
  return queryOptions({
    queryKey: ["books", filter] as const,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{ books: Book[]; totalBookCount: number }> => {
      const sorting = filter?.sorting?.[0];
      const res = await backend.books.$get({
        query: {
          searchString: filter?.searchString || undefined,
          title: filter?.title || undefined,
          categoryName: filter?.categoryName || undefined,
          publisher: filter?.publisher || undefined,
          minYear: filter?.minYear,
          maxYear: filter?.maxYear,
          availableOnly: filter?.availableOnly,
          pageIndex: filter?.pagination?.pageIndex,
          pageSize: filter?.pagination?.pageSize,
          sortBy: sorting?.id,
          sortDesc: sorting !== undefined ? sorting.desc : undefined,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to fetch books from backend");
      }

      const data = await res.json();
      return {
        books: data.books.map((b) => ({
          ...b,
          coverUrl: b.coverUrl ?? "",
        })),
        totalBookCount: data.totalBookCount,
      };
    },
  });
}

export function userBorrowedBookListOptions(
  userId: string,
  filter?: BookFilter,
) {
  return queryOptions({
    queryKey: ["borrowed-books", userId, filter] as const,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{
      books: BorrowedBook[];
      totalBookCount: number;
    }> => {
      return getUserBorrowedBooks(userId, filter);
    },
  });
}

export function adminBorrowingListOptions(filter?: AdminBorrowingFilter) {
  return queryOptions({
    queryKey: ["admin-borrowings", filter] as const,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{
      borrowings: AdminBorrowing[];
      totalCount: number;
    }> => {
      return getAdminBorrowings(filter);
    },
  });
}

export function adminUserDetailOptions(userId: string) {
  return queryOptions({
    queryKey: ["admin-user", userId] as const,
    queryFn: async (): Promise<User | undefined> => {
      return getUserById(userId);
    },
  });
}

export function adminBookDetailOptions(bookId: string) {
  return queryOptions({
    queryKey: ["admin-book", bookId] as const,
    queryFn: async (): Promise<Book | undefined> => {
      const res = await backend.books[":bookId"].$get({
        param: { bookId },
      });
      if (res.status === 404) {
        return undefined;
      }
      if (!res.ok) {
        throw new Error("Failed to fetch book details");
      }
      const data = await res.json();
      return {
        ...data,
        coverUrl: data.coverUrl ?? "",
      };
    },
  });
}

export function userActiveBorrowingsOptions(userId: string) {
  return queryOptions({
    queryKey: ["user-active-borrowings", userId] as const,
    queryFn: async (): Promise<Borrowing[]> => {
      return getUserActiveBorrowings(userId);
    },
  });
}
