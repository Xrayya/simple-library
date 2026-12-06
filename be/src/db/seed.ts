import { db } from "./db";
import { books, borrowings, users } from "./schema";

const seedBooks = [
  {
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
    title: "Clean Code",
    publisher: "Prentice Hall",
    year: 2008,
    edition: 1,
    description:
      "A handbook of agile software craftsmanship with best practices for writing readable, maintainable code.",
    categoryName: "cat-tech",
    coverUrl: "https://images.unsplash.com/photo-1532012164546-f432f2e3777f",
    totalCopies: 8,
    availableCopies: 2,
  },
  {
    title: "To Kill a Mockingbird",
    publisher: "J. B. Lippincott & Co.",
    year: 1960,
    edition: 1,
    description:
      "The unforgettable novel of a childhood in a sleepy Southern town and the crisis of conscience that rocked it.",
    categoryName: "cat-fiction",
    coverUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f",
    totalCopies: 5,
    availableCopies: 1,
  },
  {
    title: "1984",
    publisher: "Secker & Warburg",
    year: 1949,
    edition: 1,
    description:
      "A dystopian social science fiction novel and cautionary tale about totalitarianism, mass surveillance, and repressive regimentation.",
    categoryName: "cat-fiction",
    coverUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794",
    totalCopies: 6,
    availableCopies: 3,
  },
  {
    title: "A Brief History of Time",
    publisher: "Bantam Books",
    year: 1988,
    edition: 1,
    description:
      "From the Big Bang to Black Holes, exploring the cosmic questions that humanity has contemplated for centuries.",
    categoryName: "cat-science",
    coverUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa",
    totalCopies: 4,
    availableCopies: 0,
  },
  {
    title: "Sapiens: A Brief History of Humankind",
    publisher: "Harper",
    year: 2014,
    edition: 1,
    description:
      "Explores how biology and history have defined us and enhanced our understanding of what it means to be human.",
    categoryName: "cat-history",
    coverUrl: "https://images.unsplash.com/photo-1461360370896-922624d12aa1",
    totalCopies: 7,
    availableCopies: 5,
  },
  {
    title: "The Pragmatic Programmer",
    publisher: "Addison-Wesley",
    year: 2019,
    edition: 2,
    description:
      "Your journey to mastery: from coding methodologies to career development in modern software engineering.",
    categoryName: "cat-tech",
    coverUrl: "https://images.unsplash.com/photo-1515879218367-8466d910aaa4",
    totalCopies: 5,
    availableCopies: 3,
  },
  {
    title: "Guns, Germs, and Steel",
    publisher: "W. W. Norton & Company",
    year: 1997,
    edition: 1,
    description:
      "The fates of human societies: exploring the environmental and geographical factors that shaped the modern world.",
    categoryName: "cat-history",
    coverUrl: "https://images.unsplash.com/photo-1447069387593-a5de076249c5",
    totalCopies: 3,
    availableCopies: 0,
  },
  {
    title: "Thinking, Fast and Slow",
    publisher: "Farrar, Straus and Giroux",
    year: 2011,
    edition: 1,
    description:
      "A groundbreaking tour of the mind explaining the two systems that drive the way we think and make choices.",
    categoryName: "cat-science",
    coverUrl: "https://images.unsplash.com/photo-1506880018603-83d5b814b5a6",
    totalCopies: 9,
    availableCopies: 6,
  },
  {
    title: "The Great Gatsby",
    publisher: "Charles Scribner's Sons",
    year: 1925,
    edition: 1,
    description:
      "The story of the fabulously wealthy Jay Gatsby and his new love for the beautiful Daisy Buchanan.",
    categoryName: "cat-fiction",
    coverUrl: "https://images.unsplash.com/photo-1476275466078-4007374efbbe",
    totalCopies: 6,
    availableCopies: 2,
  },
];

export async function seed() {
  const existing = await db.select().from(books).limit(1);
  if (existing.length === 0) {
    console.log("Seeding books...");
    await db.insert(books).values(seedBooks);
    console.log("Seeded", seedBooks.length, "books successfully.");
  } else {
    console.log("Books table already contains data, skipping seed.");
  }

  const existingBorrowings = await db.select().from(borrowings).limit(1);
  if (existingBorrowings.length === 0) {
    const allUsers = await db.select().from(users).limit(5);
    const allBooks = await db.select().from(books).limit(10);
    if (allUsers.length > 0 && allBooks.length > 0) {
      console.log("Seeding borrowings...");
      const sampleBorrowings = [
        {
          userId: allUsers[0].id,
          bookId: allBooks[0].id,
          status: 0, // Requested
          requestDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
        {
          userId: allUsers[0].id,
          bookId: allBooks[1].id,
          status: 2, // Borrowed
          requestDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          borrowedDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
          dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        },
        {
          userId: allUsers[0].id,
          bookId: allBooks[2].id,
          status: 3, // Returned
          requestDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
          borrowedDate: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000),
          dueDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
          returnedDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        },
      ];
      await db.insert(borrowings).values(sampleBorrowings);
      console.log("Seeded", sampleBorrowings.length, "borrowings successfully.");
    }
  }
}

seed()
  .catch(console.error)
  .finally(() => process.exit(0));
