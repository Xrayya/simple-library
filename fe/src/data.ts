import type { PaginationState, SortingState } from "@tanstack/react-table";

export type Book = {
  id: string;
  title: string;
  publisher: string;
  year: number;
  edition: number;
  description: string;
  categoryName: string;
  coverUrl: string;
  totalCopies: number;
  availableCopies: number;
};

export type BookFilter = {
  searchString?: string;
  title?: string;
  categoryName?: string;
  publisher?: string;
  minYear?: number;
  maxYear?: number;
  availableOnly?: boolean;
  pageIndex?: number;
  pageSize?: number;
  sortBy?: string;
  sortDesc?: boolean;
};

// INFO: [Legacy Sandbox / Blueprint] In-memory mock data.
// The frontend now fetches live data from the Hono backend via React Query.
// Preserved as reference/blueprint for prototyping and offline development.
export const mockBooks: Book[] = [
  {
    id: "b101",
    title: "Designing Data-Intensive Applications",
    publisher: "O'Reilly Media",
    year: 2017,
    edition: 1,
    description:
      "An in-depth guide to the architecture and principles underlying reliable, scalable, and maintainable systems.",
    categoryName: "cat-tech",
    coverUrl: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c",
    totalCopies: 10,
    availableCopies: 4,
  },
  {
    id: "b102",
    title: "Clean Code",
    publisher: "Prentice Hall",
    year: 2008,
    edition: 1,
    description:
      "A handbook of agile software craftsmanship packed with practical examples and refactoring techniques.",
    categoryName: "cat-tech",
    coverUrl: "https://images.unsplash.com/photo-1532012197267-da84d127e765",
    totalCopies: 8,
    availableCopies: 2,
  },
  {
    id: "b103",
    title: "The Pragmatic Programmer",
    publisher: "Addison-Wesley",
    year: 2019,
    edition: 2,
    description:
      "Your journey to mastery: practical advice on software development, career growth, and code architecture.",
    categoryName: "cat-tech",
    coverUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794",
    totalCopies: 6,
    availableCopies: 1,
  },
  {
    id: "b104",
    title: "Refactoring: Improving the Design of Existing Code",
    publisher: "Addison-Wesley",
    year: 2018,
    edition: 2,
    description:
      "A comprehensive catalog of refactorings and code smells to transform legacy code into clean architecture.",
    categoryName: "cat-tech",
    coverUrl: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e",
    totalCopies: 5,
    availableCopies: 5,
  },
  {
    id: "b105",
    title: "Dune",
    publisher: "Chilton Books",
    year: 1965,
    edition: 1,
    description:
      "Set on the desert planet Arrakis, a masterwork of political intrigue, religion, and ecology.",
    categoryName: "cat-sci-fi",
    coverUrl: "https://images.unsplash.com/photo-1506880018603-83d5b814b5a6",
    totalCopies: 12,
    availableCopies: 3,
  },
  {
    id: "b106",
    title: "Neuromancer",
    publisher: "Ace Books",
    year: 1984,
    edition: 1,
    description:
      "The seminal cyberpunk novel following Case, a washed-up computer hacker hired for a mysterious heist.",
    categoryName: "cat-sci-fi",
    coverUrl: "https://images.unsplash.com/photo-1516979187457-637abb4f9353",
    totalCopies: 4,
    availableCopies: 0,
  },
  {
    id: "b107",
    title: "Foundation",
    publisher: "Gnome Press",
    year: 1951,
    edition: 1,
    description:
      "Psychohistorian Hari Seldon foresees the fall of the Galactic Empire and creates a foundation to save civilization.",
    categoryName: "cat-sci-fi",
    coverUrl: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6",
    totalCopies: 7,
    availableCopies: 6,
  },
  {
    id: "b108",
    title: "Sapiens: A Brief History of Humankind",
    publisher: "Harper",
    year: 2015,
    edition: 1,
    description:
      "A narrative tracing how biology and history have defined us and enhanced our understanding of humanity.",
    categoryName: "cat-history",
    coverUrl: "https://images.unsplash.com/photo-1457369804613-52c61a468e7d",
    totalCopies: 15,
    availableCopies: 9,
  },
  {
    id: "b109",
    title: "Atomic Habits",
    publisher: "Avery",
    year: 2018,
    edition: 1,
    description:
      "An easy and proven framework for improving your life through tiny daily behavior changes.",
    categoryName: "cat-self-help",
    coverUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f",
    totalCopies: 20,
    availableCopies: 11,
  },
  {
    id: "b110",
    title: "Deep Work",
    publisher: "Grand Central Publishing",
    year: 2016,
    edition: 1,
    description:
      "Rules for focused success in a distracted world, prioritizing cognitive load for maximum performance.",
    categoryName: "cat-self-help",
    coverUrl: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d",
    totalCopies: 9,
    availableCopies: 2,
  },
  {
    id: "b111",
    title: "The Hobbit",
    publisher: "George Allen & Unwin",
    year: 1937,
    edition: 1,
    description:
      "Bilbo Baggins leaves his peaceful life in the Shire to embark on a quest to reclaim the Lonely Mountain.",
    categoryName: "cat-fantasy",
    coverUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475",
    totalCopies: 14,
    availableCopies: 8,
  },
  {
    id: "b112",
    title: "The Name of the Wind",
    publisher: "DAW Books",
    year: 2007,
    edition: 1,
    description:
      "The tale of Kvothe, a magically gifted young man who grows to become a notorious wizard.",
    categoryName: "cat-fantasy",
    coverUrl: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f",
    totalCopies: 5,
    availableCopies: 2,
  },
  {
    id: "b113",
    title: "Structure and Interpretation of Computer Programs",
    publisher: "MIT Press",
    year: 1996,
    edition: 2,
    description:
      "A foundational text on computer science principles using Scheme to demonstrate abstraction and programming paradigms.",
    categoryName: "cat-tech",
    coverUrl: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5",
    totalCopies: 3,
    availableCopies: 1,
  },
  {
    id: "b114",
    title: "1984",
    publisher: "Secker & Warburg",
    year: 1949,
    edition: 1,
    description:
      "A dystopian novel exploring total government surveillance, propaganda, and thought control under Big Brother.",
    categoryName: "cat-fiction",
    coverUrl: "https://images.unsplash.com/photo-1531988042231-d39a9cc12a9a",
    totalCopies: 11,
    availableCopies: 7,
  },
  {
    id: "b115",
    title: "To Kill a Mockingbird",
    publisher: "J. B. Lippincott & Co.",
    year: 1960,
    edition: 1,
    description:
      "A novel about growth, racial injustice, and compassion in the American South seen through young Scout's eyes.",
    categoryName: "cat-fiction",
    coverUrl: "https://images.unsplash.com/photo-1476275466078-4007374efbbe",
    totalCopies: 10,
    availableCopies: 5,
  },
  {
    id: "b116",
    title: "Thinking, Fast and Slow",
    publisher: "Farrar, Straus and Giroux",
    year: 2011,
    edition: 1,
    description:
      "An investigation into two modes of thought: fast, intuitive thinking vs. slow, deliberate logical reasoning.",
    categoryName: "cat-psychology",
    coverUrl: "https://images.unsplash.com/photo-1507842217343-583bb7270b66",
    totalCopies: 8,
    availableCopies: 3,
  },
  {
    id: "b117",
    title: "JavaScript: The Good Parts",
    publisher: "O'Reilly Media",
    year: 2008,
    edition: 1,
    description:
      "Uncovers the elegant, highly expressive features of JavaScript while avoiding its bad features.",
    categoryName: "cat-tech",
    coverUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97",
    totalCopies: 6,
    availableCopies: 6,
  },
  {
    id: "b118",
    title: "The Psychology of Money",
    publisher: "Harriman House",
    year: 2020,
    edition: 1,
    description:
      "Timeless lessons on wealth, greed, and happiness exploring how people think about financial decisions.",
    categoryName: "cat-finance",
    coverUrl: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44",
    totalCopies: 12,
    availableCopies: 10,
  },
  {
    id: "b119",
    title: "Zero to One",
    publisher: "Crown Business",
    year: 2014,
    edition: 1,
    description:
      "Notes on startups, building the future, and how to create breakthrough innovations rather than incremental copies.",
    categoryName: "cat-business",
    coverUrl: "https://images.unsplash.com/photo-1519389950473-47ba0277781c",
    totalCopies: 7,
    availableCopies: 2,
  },
  {
    id: "b120",
    title: "Good to Great",
    publisher: "HarperBusiness",
    year: 2001,
    edition: 1,
    description:
      "A study on why some companies make the leap to long-term greatness while others fail to sustain success.",
    categoryName: "cat-business",
    coverUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab",
    totalCopies: 5,
    availableCopies: 0,
  },
];

export const bookCategories = Array.from(
  new Set(mockBooks.map((b) => b.categoryName)),
).sort();

// INFO: [Legacy Sandbox / Blueprint] In-memory local resolvers.
// These client-side filtering and sorting functions were used prior to connecting the Hono backend.
// Preserved as blueprints for client-side table/pagination algorithms.
export function getBooks(filter?: BookFilter): {
  books: Book[];
  totalBookCount: number;
} {
  let result = [...mockBooks];

  if (filter?.searchString) {
    const search = filter.searchString.toLowerCase();
    result = result.filter(
      (book) =>
        book.title.toLowerCase().includes(search) ||
        book.description.toLowerCase().includes(search),
    );
  }

  if (filter?.title) {
    const title = filter.title.toLowerCase();
    result = result.filter((book) => book.title.toLowerCase().includes(title));
  }

  if (filter?.categoryName && filter.categoryName !== "all") {
    result = result.filter(
      (book) =>
        book.categoryName.toLowerCase() === filter.categoryName!.toLowerCase(),
    );
  }

  if (filter?.publisher) {
    const publisher = filter.publisher.toLowerCase();
    result = result.filter((book) =>
      book.publisher.toLowerCase().includes(publisher),
    );
  }

  if (filter?.minYear !== undefined && !Number.isNaN(filter.minYear)) {
    result = result.filter((book) => book.year >= filter.minYear!);
  }

  if (filter?.maxYear !== undefined && !Number.isNaN(filter.maxYear)) {
    result = result.filter((book) => book.year <= filter.maxYear!);
  }

  if (filter?.availableOnly) {
    result = result.filter((book) => book.availableCopies > 0);
  }

  if (filter?.sorting) {
    filter.sorting.forEach(({ id, desc }) => {
      const orderFnString: (a: string, b: string) => number = desc
        ? (a, b) => b.localeCompare(a)
        : (a, b) => a.localeCompare(b);
      const orderFnNumber: (a: number, b: number) => number = desc
        ? (a, b) => b - a
        : (a, b) => a - b;

      switch (id) {
        case "title":
          result = result.sort((a, b) => orderFnString(a.title, b.title));
          break;
        case "categoryName":
          result = result.sort((a, b) =>
            orderFnString(a.categoryName, b.categoryName),
          );
          break;
        case "year":
          result = result.sort((a, b) => orderFnNumber(a.year, b.year));
          break;
        case "publisher":
          result = result.sort((a, b) =>
            orderFnString(a.publisher, b.publisher),
          );
          break;
        case "copies":
          result = result.sort((a, b) =>
            orderFnNumber(a.availableCopies, b.availableCopies),
          );
          break;
        default:
          break;
      }
    });
  }

  const totalBookCount = result.length;

  if (filter?.pagination) {
    const start = filter.pagination.pageIndex * filter.pagination.pageSize;
    const end = start + filter.pagination.pageSize;
    result = result.slice(start, end);
  }

  return { books: result, totalBookCount };
}

export enum UserRole {
  User,
  Admin,
}

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  activeLoansCount: number;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image: string;
  activeLoansCount: number;
};

export type UserFilter = {
  searchString?: string;
  role?: number;
  pagination?: PaginationState;
  sorting?: SortingState;
};

export type PatronStats = {
  activeLoansCount: number;
  maxActiveLoans: number;
  lifetimeLoansCount: number;
  returnedCount: number;
  returnedOnTimeCount: number;
  overdueCount: number;
  onTimeRate: number;
  favoriteCategory: string | null;
  categoryBreakdown: { category: string; count: number; percentage: number }[];
  earliestDueDate: string | null;
  earliestDueBookTitle: string | null;
  isOverdue: boolean;
};

export type AdminStats = {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  inventoryUtilizationRate: number;
  zeroStockBooksCount: number;
  statusCounts: {
    requested: number;
    readyToPickUp: number;
    borrowed: number;
    returned: number;
    overdue: number;
    rejected: number;
  };
  totalActiveLoans: number;
  topBorrowedBooks: {
    bookId: string;
    title: string;
    publisher: string;
    category: string;
    coverImage: string;
    borrowCount: number;
  }[];
  categoryBreakdown: {
    category: string;
    totalBooks: number;
    borrowCount: number;
  }[];
  totalPatrons: number;
  activePatronsCount: number;
};

// INFO: [Legacy Sandbox / Blueprint] In-memory mock users array from early prototyping.
export const mockUsers: User[] = [
  {
    id: "u101",
    name: "John Doe",
    email: "john.doe@example.com",
    role: UserRole.User,
  },
  {
    id: "u102",
    name: "Admin Jane",
    email: "admin.jane@example.com",
    role: UserRole.Admin,
  },
];

export enum BorrowingStatus {
  Requested,
  ReadyToPickUp,
  Borrowed,
  Returned,
  Overdue,
  Rejected,
}

export type Borrowing = {
  id: string;
  userId: string;
  bookId: string;
  status: BorrowingStatus;
  requestDate: string;
  borrowedDate?: string;
  dueDate?: string;
  returnedDate?: string;
  renewalCount?: number;
};

// INFO: [Legacy Sandbox / Blueprint] In-memory mock borrowings array from early prototyping.
export const mockBorrowings: Borrowing[] = [
  {
    id: "br101",
    userId: "u101",
    bookId: "b101",
    status: BorrowingStatus.Requested,
    requestDate: "2026-12-05",
  },
  {
    id: "br102",
    userId: "u101",
    bookId: "b102",
    status: BorrowingStatus.ReadyToPickUp,
    requestDate: "2026-12-04",
  },
  {
    id: "br103",
    userId: "u101",
    bookId: "b103",
    status: BorrowingStatus.Borrowed,
    requestDate: "2026-12-01",
    borrowedDate: "2026-12-02",
    dueDate: "2026-12-09",
  },
  {
    id: "br104",
    userId: "u101",
    bookId: "b104",
    status: BorrowingStatus.Returned,
    requestDate: "2026-11-20",
    borrowedDate: "2026-11-21",
    dueDate: "2026-11-28",
    returnedDate: "2026-11-26",
  },
  {
    id: "br105",
    userId: "u101",
    bookId: "b105",
    status: BorrowingStatus.Overdue,
    requestDate: "2026-11-10",
    borrowedDate: "2026-11-11",
    dueDate: "2026-11-18",
  },
  {
    id: "br106",
    userId: "u102",
    bookId: "b106",
    status: BorrowingStatus.Requested,
    requestDate: "2026-12-06",
  },
  {
    id: "br107",
    userId: "u102",
    bookId: "b107",
    status: BorrowingStatus.ReadyToPickUp,
    requestDate: "2026-12-03",
  },
  {
    id: "br108",
    userId: "u101",
    bookId: "b108",
    status: BorrowingStatus.Rejected,
    requestDate: "2026-11-28",
  },
  {
    id: "br109",
    userId: "u102",
    bookId: "b109",
    status: BorrowingStatus.Returned,
    requestDate: "2026-11-15",
    borrowedDate: "2026-11-16",
    dueDate: "2026-11-23",
    returnedDate: "2026-11-22",
  },
  {
    id: "br110",
    userId: "u101",
    bookId: "b110",
    status: BorrowingStatus.Overdue,
    requestDate: "2026-11-01",
    borrowedDate: "2026-11-02",
    dueDate: "2026-11-09",
  },
];

export type BorrowedBook = Book & {
  borrowingId: string;
  status: BorrowingStatus;
  requestDate?: string;
  borrowedDate?: string;
  dueDate?: string;
  returnedDate?: string;
  renewalCount?: number;
};

export function getUserBorrowedBooks(
  userId: string,
  filter?: BookFilter,
): {
  books: BorrowedBook[];
  totalBookCount: number;
} {
  const userBorrowings = mockBorrowings.filter((b) => b.userId === userId);

  let result: BorrowedBook[] = userBorrowings
    .map((borrowing) => {
      const book = mockBooks.find((b) => b.id === borrowing.bookId);
      if (!book) return null;
      return {
        ...book,
        borrowingId: borrowing.id,
        status: borrowing.status,
        requestDate: borrowing.requestDate,
        borrowedDate: borrowing.borrowedDate,
        dueDate: borrowing.dueDate,
        returnedDate: borrowing.returnedDate,
      };
    })
    .filter((item): item is BorrowedBook => item !== null);

  if (filter?.searchString) {
    const search = filter.searchString.toLowerCase();
    result = result.filter(
      (book) =>
        book.title.toLowerCase().includes(search) ||
        book.description.toLowerCase().includes(search),
    );
  }

  if (filter?.sorting) {
    filter.sorting.forEach(({ id, desc }) => {
      const orderFnString: (a: string, b: string) => number = desc
        ? (a, b) => b.localeCompare(a)
        : (a, b) => a.localeCompare(b);
      const orderFnNumber: (a: number, b: number) => number = desc
        ? (a, b) => b - a
        : (a, b) => a - b;

      switch (id) {
        case "title":
          result = result.sort((a, b) => orderFnString(a.title, b.title));
          break;
        case "categoryName":
          result = result.sort((a, b) =>
            orderFnString(a.categoryName, b.categoryName),
          );
          break;
        case "year":
          result = result.sort((a, b) => orderFnNumber(a.year, b.year));
          break;
        case "publisher":
          result = result.sort((a, b) =>
            orderFnString(a.publisher, b.publisher),
          );
          break;
        case "copies":
          result = result.sort((a, b) =>
            orderFnNumber(a.availableCopies, b.availableCopies),
          );
          break;
        case "status":
          result = result.sort((a, b) => orderFnNumber(a.status, b.status));
          break;
        default:
          break;
      }
    });
  }

  const totalBookCount = result.length;

  if (filter?.pagination) {
    const start = filter.pagination.pageIndex * filter.pagination.pageSize;
    const end = start + filter.pagination.pageSize;
    result = result.slice(start, end);
  }

  return { books: result, totalBookCount };
}

export type AdminBorrowing = Borrowing & {
  bookTitle: string;
  bookPublisher: string;
  userName: string;
  userEmail: string;
};

export function getUserById(id: string): User | undefined {
  return mockUsers.find((u) => u.id === id);
}

export function getBookById(id: string): Book | undefined {
  return mockBooks.find((b) => b.id === id);
}

export type AdminBorrowingFilter = {
  searchString?: string;
  userId?: string;
  bookId?: string;
  pagination?: PaginationState;
  sorting?: SortingState;
};

export function getAdminBorrowings(filter?: AdminBorrowingFilter): {
  borrowings: AdminBorrowing[];
  totalCount: number;
} {
  // Check overdue for any Borrowed items where dueDate < today
  const today = new Date().toISOString().slice(0, 10);
  for (const b of mockBorrowings) {
    if (
      b.status === BorrowingStatus.Borrowed &&
      b.dueDate &&
      b.dueDate < today
    ) {
      b.status = BorrowingStatus.Overdue;
    }
  }

  let result: AdminBorrowing[] = mockBorrowings.map((b) => {
    const book = mockBooks.find((bk) => bk.id === b.bookId);
    const user = mockUsers.find((u) => u.id === b.userId);
    return {
      ...b,
      bookTitle: book?.title ?? "Unknown Book",
      bookPublisher: book?.publisher ?? "",
      userName: user?.name ?? "Unknown User",
      userEmail: user?.email ?? "",
    };
  });

  if (filter?.userId) {
    result = result.filter((item) => item.userId === filter.userId);
  }

  if (filter?.bookId) {
    result = result.filter((item) => item.bookId === filter.bookId);
  }

  if (filter?.searchString) {
    const search = filter.searchString.toLowerCase();
    result = result.filter(
      (item) =>
        item.bookTitle.toLowerCase().includes(search) ||
        item.userName.toLowerCase().includes(search) ||
        item.userEmail.toLowerCase().includes(search),
    );
  }

  if (filter?.sorting) {
    filter.sorting.forEach(({ id, desc }) => {
      const orderFnString: (a: string, b: string) => number = desc
        ? (a, b) => b.localeCompare(a)
        : (a, b) => a.localeCompare(b);
      const orderFnNumber: (a: number, b: number) => number = desc
        ? (a, b) => b - a
        : (a, b) => a - b;

      switch (id) {
        case "bookTitle":
          result = result.sort((a, b) =>
            orderFnString(a.bookTitle, b.bookTitle),
          );
          break;
        case "userName":
          result = result.sort((a, b) => orderFnString(a.userName, b.userName));
          break;
        case "requestDate":
          result = result.sort((a, b) =>
            orderFnString(a.requestDate, b.requestDate),
          );
          break;
        case "dueDate":
          result = result.sort((a, b) =>
            orderFnString(a.dueDate ?? "", b.dueDate ?? ""),
          );
          break;
        case "status":
          result = result.sort((a, b) => orderFnNumber(a.status, b.status));
          break;
        default:
          break;
      }
    });
  }

  const totalCount = result.length;

  if (filter?.pagination) {
    const start = filter.pagination.pageIndex * filter.pagination.pageSize;
    const end = start + filter.pagination.pageSize;
    result = result.slice(start, end);
  }

  return { borrowings: result, totalCount };
}

export function updateBorrowingStatus(
  borrowingId: string,
  newStatus: BorrowingStatus,
): Borrowing | undefined {
  const borrowing = mockBorrowings.find((b) => b.id === borrowingId);
  if (!borrowing) return undefined;

  borrowing.status = newStatus;
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);

  if (newStatus === BorrowingStatus.Borrowed) {
    borrowing.borrowedDate = dateStr;
    const dueDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    borrowing.dueDate = dueDate.toISOString().slice(0, 10);
  } else if (newStatus === BorrowingStatus.Returned) {
    borrowing.returnedDate = dateStr;
    const book = mockBooks.find((bk) => bk.id === borrowing.bookId);
    if (book && book.availableCopies < book.totalCopies) {
      book.availableCopies += 1;
    }
  } else if (newStatus === BorrowingStatus.Rejected) {
    const book = mockBooks.find((bk) => bk.id === borrowing.bookId);
    if (book && book.availableCopies < book.totalCopies) {
      book.availableCopies += 1;
    }
  }

  return borrowing;
}

export function getUserActiveBorrowings(userId: string): Borrowing[] {
  const activeStatuses = [
    BorrowingStatus.Requested,
    BorrowingStatus.ReadyToPickUp,
    BorrowingStatus.Borrowed,
    BorrowingStatus.Overdue,
  ];
  return mockBorrowings.filter(
    (b) => b.userId === userId && activeStatuses.includes(b.status),
  );
}

export function getUserActiveBorrowingForBook(
  userId: string,
  bookId: string,
): Borrowing | undefined {
  const activeStatuses = [
    BorrowingStatus.Requested,
    BorrowingStatus.ReadyToPickUp,
    BorrowingStatus.Borrowed,
    BorrowingStatus.Overdue,
  ];
  return mockBorrowings.find(
    (b) =>
      b.userId === userId &&
      b.bookId === bookId &&
      activeStatuses.includes(b.status),
  );
}

export function borrowBook(
  userId: string,
  bookId: string,
): { success: boolean; message: string; borrowing?: Borrowing } {
  const book = mockBooks.find((b) => b.id === bookId);
  if (!book) {
    throw new Error("Book not found");
  }

  if (book.availableCopies <= 0) {
    throw new Error("No copies available for borrowing");
  }

  const existing = getUserActiveBorrowingForBook(userId, bookId);
  if (existing) {
    throw new Error(
      `You already have an active request or loan for this book (${existing.status})`,
    );
  }

  book.availableCopies -= 1;

  const newBorrowing: Borrowing = {
    id: `br${Date.now()}`,
    userId,
    bookId,
    status: BorrowingStatus.Requested,
    requestDate: new Date().toISOString().slice(0, 10),
  };

  mockBorrowings.unshift(newBorrowing);

  return {
    success: true,
    message: "Borrowing request submitted successfully",
    borrowing: newBorrowing,
  };
}

export type NewBookInput = {
  title: string;
  categoryName: string;
  publisher: string;
  year: number;
  edition: number;
  description: string;
  coverUrl?: string;
  totalCopies: number;
};

export type UpdateBookInput = Partial<NewBookInput>;

export function createBook(input: NewBookInput): Book {
  const numericIds = mockBooks
    .map((b) => Number.parseInt(b.id.replace(/\D/g, ""), 10))
    .filter((n) => !Number.isNaN(n));
  const nextId = (Math.max(0, ...numericIds) + 1).toString();

  const newBook: Book = {
    id: `b${nextId}`,
    title: input.title.trim(),
    categoryName: input.categoryName.trim(),
    publisher: input.publisher.trim(),
    year: input.year,
    edition: input.edition,
    description: input.description.trim(),
    coverUrl:
      input.coverUrl?.trim() ||
      "https://images.unsplash.com/photo-1544947950-fa07a98d237f",
    totalCopies: input.totalCopies,
    availableCopies: input.totalCopies,
  };

  mockBooks.unshift(newBook);
  return newBook;
}

export function updateBook(bookId: string, updates: UpdateBookInput): Book {
  const index = mockBooks.findIndex((b) => b.id === bookId);
  if (index === -1) {
    throw new Error(`Book with id ${bookId} not found`);
  }

  const current = mockBooks[index];
  let newAvailableCopies = current.availableCopies;

  if (
    updates.totalCopies !== undefined &&
    updates.totalCopies !== current.totalCopies
  ) {
    const diff = updates.totalCopies - current.totalCopies;
    newAvailableCopies = Math.max(
      0,
      Math.min(updates.totalCopies, current.availableCopies + diff),
    );
  }

  const updated: Book = {
    ...current,
    title: updates.title !== undefined ? updates.title.trim() : current.title,
    categoryName:
      updates.categoryName !== undefined
        ? updates.categoryName.trim()
        : current.categoryName,
    publisher:
      updates.publisher !== undefined
        ? updates.publisher.trim()
        : current.publisher,
    year: updates.year !== undefined ? updates.year : current.year,
    edition: updates.edition !== undefined ? updates.edition : current.edition,
    description:
      updates.description !== undefined
        ? updates.description.trim()
        : current.description,
    coverUrl:
      updates.coverUrl !== undefined
        ? updates.coverUrl.trim() || current.coverUrl
        : current.coverUrl,
    totalCopies: updates.totalCopies ?? current.totalCopies,
    availableCopies: newAvailableCopies,
  };

  mockBooks[index] = updated;
  return updated;
}

export function canDeleteBook(bookId: string): {
  canDelete: boolean;
  reason?: string;
} {
  const activeStatuses = [
    BorrowingStatus.Requested,
    BorrowingStatus.ReadyToPickUp,
    BorrowingStatus.Borrowed,
    BorrowingStatus.Overdue,
  ];
  const hasActive = mockBorrowings.some(
    (b) => b.bookId === bookId && activeStatuses.includes(b.status),
  );
  if (hasActive) {
    return {
      canDelete: false,
      reason:
        "Cannot delete book while there are active requests or borrowed copies.",
    };
  }
  return { canDelete: true };
}

export function deleteBook(bookId: string): {
  success: boolean;
  error?: string;
} {
  const check = canDeleteBook(bookId);
  if (!check.canDelete) {
    return { success: false, error: check.reason };
  }

  const index = mockBooks.findIndex((b) => b.id === bookId);
  if (index === -1) {
    return { success: false, error: "Book not found." };
  }

  mockBooks.splice(index, 1);
  return { success: true };
}
