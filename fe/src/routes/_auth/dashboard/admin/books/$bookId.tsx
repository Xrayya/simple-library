import { AdminBorrowingTable } from "#/components/admin-borrowing-table.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "#/components/ui/alert-dialog.tsx";
import { Badge } from "#/components/ui/badge.tsx";
import { BookCover } from "#/components/book-cover.tsx";
import { Button } from "#/components/ui/button.tsx";
import { Card, CardContent } from "#/components/ui/card.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#/components/ui/dialog.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Label } from "#/components/ui/label.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { Textarea } from "#/components/ui/textarea.tsx";
import {
  bookCategories,
  BorrowingStatus,
  type Book,
  type UpdateBookInput,
} from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import {
  adminBookDetailOptions,
  adminBorrowingListOptions,
} from "#/lib/query.ts";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import type { PaginationState, SortingState } from "@tanstack/react-table";
import {
  ArrowLeft,
  Building2,
  Calendar,
  Layers,
  Pencil,
  Tag,
  Trash2,
} from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Route as adminBorrowingsRoute } from "#/routes/_auth/dashboard/admin/borrowings.tsx";
import { Route as adminBooksRoute } from "#/routes/_auth/dashboard/admin/books/index.tsx";

export const Route = createFileRoute("/_auth/dashboard/admin/books/$bookId")({
  component: RouteComponent,
});

function EditBookDialog({
  book,
  open,
  onOpenChange,
}: {
  book: Book;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (data: UpdateBookInput) => {
      const res = await backend.books[":bookId"].$put({
        param: { bookId: book.id },
        json: {
          title: data.title,
          categoryName: data.categoryName,
          publisher: data.publisher,
          year: data.year,
          edition: data.edition,
          totalCopies: data.totalCopies,
          description: data.description,
          coverUrl: data.coverUrl || undefined,
        },
      });
      if (!res.ok) {
        throw new Error("Failed to update book");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-book", book.id],
      });
      onOpenChange(false);
    },
  });

  const form = useForm({
    defaultValues: {
      title: book.title,
      categoryName: book.categoryName,
      publisher: book.publisher,
      year: book.year.toString(),
      edition: book.edition.toString(),
      totalCopies: book.totalCopies.toString(),
      coverUrl: book.coverUrl,
      description: book.description,
    },
    onSubmit: async ({ value }) => {
      mutation.mutate({
        title: value.title,
        categoryName: value.categoryName,
        publisher: value.publisher,
        year: Number.parseInt(value.year, 10) || book.year,
        edition: Number.parseInt(value.edition, 10) || book.edition,
        totalCopies: Number.parseInt(value.totalCopies, 10) || book.totalCopies,
        coverUrl: value.coverUrl,
        description: value.description,
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit Book Details</DialogTitle>
          <DialogDescription>
            Update metadata and manage copy inventory for this title.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-4 py-2"
        >
          <form.Field
            name="title"
            children={(field) => (
              <div className="space-y-1.5">
                <Label htmlFor={field.name}>Title *</Label>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  required
                />
              </div>
            )}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <form.Field
              name="categoryName"
              children={(field) => (
                <div className="space-y-1.5">
                  <Label htmlFor={field.name}>Category *</Label>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) => field.handleChange(val as string)}
                  >
                    <SelectTrigger id={field.name} className="w-full">
                      <SelectValue placeholder="Select Category" />
                    </SelectTrigger>
                    <SelectContent side="bottom">
                      {bookCategories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            />

            <form.Field
              name="publisher"
              children={(field) => (
                <div className="space-y-1.5">
                  <Label htmlFor={field.name}>Publisher *</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                  />
                </div>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <form.Field
              name="year"
              children={(field) => (
                <div className="space-y-1.5">
                  <Label htmlFor={field.name}>Year</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="number"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </div>
              )}
            />

            <form.Field
              name="edition"
              children={(field) => (
                <div className="space-y-1.5">
                  <Label htmlFor={field.name}>Edition</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="number"
                    min={1}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </div>
              )}
            />

            <form.Field
              name="totalCopies"
              children={(field) => (
                <div className="space-y-1.5">
                  <Label htmlFor={field.name}>Total Copies *</Label>
                  <Input
                    id={field.name}
                    name={field.name}
                    type="number"
                    min={Math.max(1, book.totalCopies - book.availableCopies)}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Min {book.totalCopies - book.availableCopies} (currently
                    borrowed/requested)
                  </p>
                </div>
              )}
            />
          </div>

          <form.Field
            name="coverUrl"
            children={(field) => (
              <div className="space-y-1.5">
                <Label htmlFor={field.name}>Cover Image URL</Label>
                <Input
                  id={field.name}
                  name={field.name}
                  type="url"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </div>
            )}
          />

          <form.Field
            name="description"
            children={(field) => (
              <div className="space-y-1.5">
                <Label htmlFor={field.name}>Description</Label>
                <Textarea
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  rows={3}
                />
              </div>
            )}
          />

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteBookDialog({
  book,
  open,
  onOpenChange,
}: {
  book: Book;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const canDelete = book.availableCopies === book.totalCopies;
  const check = {
    canDelete,
    reason: canDelete
      ? undefined
      : "Cannot delete book while there are active requests or borrowed copies.",
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await backend.books[":bookId"].$delete({
        param: { bookId: book.id },
      });
      if (!res.ok) {
        throw new Error("Failed to delete book");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      onOpenChange(false);
      navigate({ to: adminBooksRoute.to });
    },
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Book Title</AlertDialogTitle>
          <AlertDialogDescription>
            {check.canDelete ? (
              <>
                Are you sure you want to permanently delete{" "}
                <span className="font-semibold text-foreground">
                  "{book.title}"
                </span>{" "}
                from the library catalog? This action cannot be undone.
              </>
            ) : (
              <span className="text-destructive font-medium">
                {check.reason}
              </span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          {check.canDelete && (
            <AlertDialogAction
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {mutation.isPending ? "Deleting..." : "Delete Book"}
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RouteComponent() {
  const { bookId } = Route.useParams();
  const queryClient = useQueryClient();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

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
      const res = await backend.borrowings[":borrowingId"].status.$patch({
        param: { borrowingId: id },
        json: { status },
      });
      if (!res.ok) {
        const err = (await res
          .json()
          .catch(() => ({ message: "Failed to update borrowing status" }))) as {
          message?: string;
        };
        throw new Error(err.message || "Failed to update borrowing status");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-borrowings"] });
      queryClient.invalidateQueries({ queryKey: ["borrowed-books"] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-book", bookId],
      });
    },
  });

  if (isBookPending && !book) {
    return (
      <div className="flex flex-col gap-6 p-4 sm:p-6 md:p-8">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="flex flex-col gap-4 p-4 sm:p-6 md:p-8">
        <Link
          to={adminBooksRoute.to}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back to Books Inventory
        </Link>
        <p className="text-muted-foreground">Book not found.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 sm:gap-8 p-4 sm:p-6 md:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm">
          <Link
            to={adminBooksRoute.to}
            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Back to Books Inventory
          </Link>
          <span className="text-muted-foreground/40">•</span>
          <Link
            to={adminBorrowingsRoute.to}
            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            Borrowings Overview
          </Link>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditOpen(true)}
            className="flex items-center gap-1.5 text-xs sm:text-sm"
          >
            <Pencil className="size-3.5" />
            <span>Edit Book</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDeleteOpen(true)}
            className="flex items-center gap-1.5 text-xs sm:text-sm text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="size-3.5" />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      <EditBookDialog
        book={book}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
      />
      <DeleteBookDialog
        book={book}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
      />

      {/* Book Information Card */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <BookCover
              title={book.title}
              author={book.publisher}
              category={book.categoryName}
              coverUrl={book.coverUrl}
              size="lg"
              className="h-48 w-32 shrink-0 rounded-md shadow-md"
            />

            <div className="flex w-full flex-1 flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight break-words">
                    {book.title}
                  </h2>
                  <Badge
                    variant="secondary"
                    className="flex items-center gap-1 text-xs"
                  >
                    <Tag className="size-3" />
                    {book.categoryName}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-muted-foreground">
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

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-3 sm:border-0 sm:pt-0 text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">
                    Available copies:
                  </span>
                  <span className="font-semibold text-foreground">
                    {book.availableCopies}
                  </span>
                  <span className="text-muted-foreground">
                    / {book.totalCopies}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground/60 break-all">
                  (Book ID: {book.id})
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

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
          placeholder="Search book borrowing records..."
          className="max-w-sm"
        />

        <div
          className={
            isFetching || isPlaceholderData
              ? "opacity-60 transition-opacity"
              : "transition-opacity"
          }
        >
          {isBorrowingsPending && !borrowingsData ? (
            <Skeleton className="h-64 w-full rounded-md" />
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
