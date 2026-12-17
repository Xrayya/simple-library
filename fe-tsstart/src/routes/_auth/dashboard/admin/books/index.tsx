import { BookTable } from "#/components/book-table.tsx";
import { Button, buttonVariants } from "#/components/ui/button.tsx";
import { cn } from "#/lib/utils.ts";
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
import { bookCategories, type NewBookInput } from "#/data.ts";
import { backend } from "#/lib/backend.ts";
import { bookListOptions } from "#/lib/query.ts";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type PaginationState, type SortingState } from "@tanstack/react-table";
import { ArrowRight, Plus } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Route as adminBookDetailRoute } from "#/routes/_auth/dashboard/admin/books/$bookId.tsx";

export const Route = createFileRoute("/_auth/dashboard/admin/books/")({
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
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const deferredFilter = useDeferredValue(globalFilter);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const { data, isPending, isFetching, isPlaceholderData, error } = useQuery(
    bookListOptions({
      searchString: deferredFilter,
      ...pagination,
      sortBy: sorting[0]?.id || undefined,
      sortDesc: sorting[0]?.desc || undefined,
    }),
  );

  if (isPending && !data) {
    return (
      <div className="flex flex-col gap-6 p-8">
        <div className="space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-9 w-32" />
        </div>
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if (error) {
    return <div className="p-8 text-destructive">Error loading books.</div>;
  }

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
            value={globalFilter}
            onChange={(e) => {
              setGlobalFilter(e.target.value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            placeholder="Search books by title, publisher, or category..."
            className="max-w-sm"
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
