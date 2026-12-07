import {
  type AdminBorrowing,
  type AdminBorrowingFilter,
  type AdminUser,
  type Book,
  type BookFilter,
  type BorrowedBook,
  type Borrowing,
  type User,
  type UserFilter,
  type UserProfile,
  type AdminStats,
  type PatronStats,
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
      const sorting = filter?.sorting?.[0];
      const res = await backend.borrowings.my[":userId"].$get({
        param: { userId },
        query: {
          searchString: filter?.searchString || undefined,
          pageIndex: filter?.pagination?.pageIndex,
          pageSize: filter?.pagination?.pageSize,
          sortBy: sorting?.id,
          sortDesc: sorting !== undefined ? sorting.desc : undefined,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to fetch borrowed books");
      }

      const data = await res.json();
      return data as { books: BorrowedBook[]; totalBookCount: number };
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
      const sorting = filter?.sorting?.[0];
      const res = await backend.borrowings.$get({
        query: {
          userId: filter?.userId || undefined,
          bookId: filter?.bookId || undefined,
          searchString: filter?.searchString || undefined,
          pageIndex: filter?.pagination?.pageIndex,
          pageSize: filter?.pagination?.pageSize,
          sortBy: sorting?.id,
          sortDesc: sorting !== undefined ? sorting.desc : undefined,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to fetch admin borrowings");
      }

      const data = await res.json();
      return data as { borrowings: AdminBorrowing[]; totalCount: number };
    },
  });
}

export function adminUserDetailOptions(userId: string) {
  return queryOptions({
    queryKey: ["admin-user", userId] as const,
    queryFn: async (): Promise<User | undefined> => {
      const res = await backend.users[":userId"].$get({
        param: { userId },
      });

      if (res.status === 404) {
        return undefined;
      }

      if (!res.ok) {
        throw new Error("Failed to fetch user details");
      }

      const data = await res.json();
      return data as User;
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
      const res = await backend.borrowings.active[":userId"].$get({
        param: { userId },
      });

      if (!res.ok) {
        throw new Error("Failed to fetch active borrowings");
      }

      const data = await res.json();
      return data as Borrowing[];
    },
  });
}

export function adminUserListOptions(filter?: UserFilter) {
  return queryOptions({
    queryKey: ["admin-users", filter] as const,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<{ users: AdminUser[]; totalCount: number }> => {
      const sorting = filter?.sorting?.[0];
      const res = await backend.users.$get({
        query: {
          searchString: filter?.searchString || undefined,
          role: filter?.role,
          pageIndex: filter?.pagination?.pageIndex,
          pageSize: filter?.pagination?.pageSize,
          sortBy:
            (sorting?.id as "name" | "email" | "role" | undefined) ?? "name",
          sortDesc: sorting !== undefined ? String(sorting.desc) : undefined,
        },
      });

      if (!res.ok) {
        throw new Error("Failed to fetch users");
      }

      const data = await res.json();
      return {
        users: data.users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          avatar: u.avatar ?? "",
          activeLoansCount: u.activeLoansCount,
        })),
        totalCount: data.totalCount,
      };
    },
  });
}

export function currentUserProfileOptions() {
  return queryOptions({
    queryKey: ["current-user-profile"] as const,
    queryFn: async (): Promise<UserProfile> => {
      const res = await backend.users.me.$get();
      if (!res.ok) {
        throw new Error("Failed to fetch user profile");
      }

      const data = await res.json();
      return {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        image: data.image ?? "",
        activeLoansCount: data.activeLoansCount,
      };
    },
  });
}

export function patronStatsQueryOptions() {
  return queryOptions({
    queryKey: ["stats", "patron"] as const,
    queryFn: async (): Promise<PatronStats> => {
      const res = await backend.stats.patron.$get();
      if (!res.ok) {
        throw new Error("Failed to fetch patron stats");
      }
      return res.json();
    },
  });
}

export function adminStatsQueryOptions() {
  return queryOptions({
    queryKey: ["stats", "admin"] as const,
    queryFn: async (): Promise<AdminStats> => {
      const res = await backend.stats.admin.$get();
      if (!res.ok) {
        throw new Error("Failed to fetch admin stats");
      }
      return res.json();
    },
  });
}
