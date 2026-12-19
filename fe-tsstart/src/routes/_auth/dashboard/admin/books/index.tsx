import { BookTable } from "#/components/book-table.tsx";
import { Button, buttonVariants } from "#/components/ui/button.tsx";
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
import { Textarea } from "#/components/ui/textarea.tsx";
import { bookCategories, type NewBookInput } from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import { bookListOptions } from "#/lib/query.ts";
import { bookSearchSchema } from "#/lib/schema.ts";
import { cn } from "#/lib/utils.ts";
import { Route as adminBookDetailRoute } from "#/routes/_auth/dashboard/admin/books/$bookId.tsx";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import {
  type OnChangeFn,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowRight, Plus } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/_auth/dashboard/admin/books/")({
  validateSearch: bookSearchSchema,
  loaderDeps: ({ search: bookFilter }) => ({ bookFilter }),
  loader: async ({ deps: { bookFilter }, context }) => {
    const bookData = await context.queryClient.query({
      ...bookListOptions(bookFilter),
      staleTime: "static",
    });

    return { bookData };
  },
  component: RouteComponent,
});

function AddBookDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (data: NewBookInput) => {
      const res = await backend.books.$post({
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
        throw new Error("Failed to create book");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      onOpenChange(false);
      form.reset();
    },
  });

  const form = useForm({
    defaultValues: {
      title: "",
      categoryName: bookCategories[0] || "cat-tech",
      publisher: "",
      year: new Date().getFullYear().toString(),
      edition: "1",
      totalCopies: "5",
      coverUrl: "",
      description: "",
    },
    onSubmit: async ({ value }) => {
      mutation.mutate({
        title: value.title,
        categoryName: value.categoryName,
        publisher: value.publisher,
        year: Number.parseInt(value.year, 10) || new Date().getFullYear(),
        edition: Number.parseInt(value.edition, 10) || 1,
        totalCopies: Math.max(1, Number.parseInt(value.totalCopies, 10) || 1),
        coverUrl: value.coverUrl,
        description: value.description,
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add New Book</DialogTitle>
          <DialogDescription>
            Enter the details to register a new book in the library catalog.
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
                  placeholder="e.g. Designing Data-Intensive Applications"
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
                    placeholder="e.g. O'Reilly Media"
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
                    placeholder="2026"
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
                    placeholder="1"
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
                    min={1}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                  />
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
                  placeholder="https://images.unsplash.com/..."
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
                  placeholder="Brief synopsis or overview of this book..."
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
              {mutation.isPending ? "Creating..." : "Add Book"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RouteComponent() {
  const { searchString, pageIndex, pageSize, sortBy, sortDesc } =
    Route.useSearch();
  const { bookData: data } = Route.useLoaderData();

  const navigate = useNavigate({ from: Route.fullPath });

  const isFetching = useRouterState({
    select: (s) => s.isLoading && s.location.pathname == Route.path,
  });

  const handleGlobalFilterChange: OnChangeFn<string> = (updater) => {
    const nextGlobalFilter =
      typeof updater === "function" ? updater(searchString ?? "") : updater;

    navigate({
      replace: true,
      search: (prev) => ({
        ...prev,
        searchString: nextGlobalFilter,
        pageIndex: 0,
      }),
    });
  };

  const handlePaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const nextPagination =
      typeof updater === "function"
        ? updater({ pageIndex: pageIndex ?? 0, pageSize: pageSize ?? 5 })
        : updater;

    navigate({
      search: (prev) => ({
        ...prev,
        pageIndex: nextPagination.pageIndex,
        pageSize: nextPagination.pageSize,
      }),
    });
  };

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    const nextSorting =
      typeof updater === "function"
        ? updater(sortBy ? [{ id: sortBy, desc: sortDesc ?? false }] : [])
        : updater;
    const nextSort = nextSorting[0];

    navigate({
      search: (prev) => ({
        ...prev,
        pageIndex: 0,
        sortBy: nextSort ? (nextSort.id as typeof sortBy) : undefined,
        sortOrder: nextSort ? (nextSort.desc ? "desc" : "asc") : undefined,
      }),
    });
  };

  const [isAddOpen, setIsAddOpen] = useState(false);

  return (
    <div className="flex flex-col gap-10 p-8">
      <section>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-lg font-semibold">Book Inventory</h3>
            <p className="text-sm text-muted-foreground">
              Manage library catalog, update stock levels, and register new
              titles.
            </p>
          </div>
          <Button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Plus className="size-4" />
            <span>Add New Book</span>
          </Button>
        </div>

        <AddBookDialog open={isAddOpen} onOpenChange={setIsAddOpen} />

        <div className="space-y-4">
          <Input
            value={searchString ?? ""}
            onChange={(e) => {
              handleGlobalFilterChange(e.target.value);
            }}
            placeholder="Search books by title, publisher, or category..."
            className="max-w-sm"
          />

          <div
            className={
              isFetching
                ? "opacity-60 transition-opacity"
                : "transition-opacity"
            }
          >
            <BookTable
              books={data?.books}
              totalBookCount={data?.totalBookCount}
              globalFilter={searchString ?? ""}
              onGlobalFilterChange={handleGlobalFilterChange}
              pagination={{
                pageIndex: pageIndex ?? 0,
                pageSize: pageSize ?? 5,
              }}
              onPaginationChange={handlePaginationChange}
              sorting={sortBy ? [{ id: sortBy, desc: sortDesc ?? false }] : []}
              onSortingChange={handleSortingChange}
              additionalColumn={[
                {
                  id: "actions",
                  header: "Actions",
                  cell: (info) => (
                    <Link
                      to={adminBookDetailRoute.to}
                      params={{ bookId: info.row.original.id }}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "flex items-center gap-1",
                      )}
                    >
                      <span>Manage</span>
                      <ArrowRight className="size-3.5" />
                    </Link>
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
