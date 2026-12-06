import {
  getAdminBorrowings,
  getBookById,
  getBooks,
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
import { keepPreviousData, queryOptions } from "@tanstack/react-query";

export function bookListOptions(filter?: BookFilter) {
  return queryOptions({
    queryKey: ["books", filter] as const,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{ books: Book[]; totalBookCount: number }> => {
      return getBooks(filter);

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
      return getBookById(bookId);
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
