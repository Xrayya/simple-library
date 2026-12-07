import type { Book } from "#/data.ts";
import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type OnChangeFn,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Fragment, useState, type ComponentProps } from "react";
import { Badge } from "#/components/ui/badge.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select.tsx";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#/components/ui/table.tsx";

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  globalFilteringFeature,
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const columns: Array<ColumnDef<typeof features, Book>> = [
  {
    accessorKey: "coverUrl",
    header: "Cover",
    cell: (info) => {
      const coverUrl = info.getValue() as string | undefined;
      return coverUrl ? (
        <img
          src={coverUrl}
          alt={info.row.original.title}
          className="h-16 w-12 rounded-md object-cover shadow-sm"
        />
      ) : (
        <div className="flex h-16 w-12 items-center justify-center rounded-md bg-muted text-muted-foreground shadow-xs">
          <BookOpen className="size-5 opacity-40" />
        </div>
      );
    },
    enableSorting: false,
  },
  {
    accessorKey: "title",
    header: "Title",
  },
  {
    accessorKey: "categoryName",
    header: "Category",
    cell: (info) => (
      <Badge variant="secondary" className="font-normal">
        {info.getValue() as string}
      </Badge>
    ),
  },
  {
    accessorKey: "year",
    header: "Year",
  },
  {
    accessorKey: "publisher",
    header: "Publisher",
  },
  {
    id: "copies",
    header: "Stock",
    cell: (info) => (
      <>
        {info.row.original.availableCopies}
        <span className="text-muted-foreground">
          /{info.row.original.totalCopies}
        </span>
      </>
    ),
  },
];

type Props = ComponentProps<typeof Table> & {
  globalFilter: string;
  onGlobalFilterChange: OnChangeFn<string>;
  pagination: PaginationState;
  onPaginationChange: OnChangeFn<PaginationState>;
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;

  books?: Book[];
  totalBookCount?: number;

  additionalColumn?: Array<ColumnDef<typeof features, Book>>;
};

export function BookTable({
  globalFilter,
  onGlobalFilterChange,
  pagination,
  onPaginationChange,
  sorting,
  onSortingChange,
  books,
  totalBookCount,
  additionalColumn,
}: Props) {
  const table = useTable(
    {
      key: "books-table",
      features,
      columns: additionalColumn ? [...columns, ...additionalColumn] : columns,
      data: books || [],
      rowCount: totalBookCount,
      state: { sorting, globalFilter, pagination },
      onSortingChange: (updater) => {
        onSortingChange(updater);
        onPaginationChange((previous) => ({ ...previous, pageIndex: 0 }));
      },
      onGlobalFilterChange: (updater) => {
        onGlobalFilterChange(updater);
        onPaginationChange((previous) => ({ ...previous, pageIndex: 0 }));
      },
      onPaginationChange,
      manualFiltering: true,
      manualSorting: true,
      manualPagination: true,
    },
    (state) => state,
  );

  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                const Icon =
                  sorted === "asc"
                    ? ArrowUp
                    : sorted === "desc"
                      ? ArrowDown
                      : ArrowUpDown;

                return (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-3 h-8 data-[state=open]:bg-accent"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        <table.FlexRender header={header} />
                        <Icon className="ml-2" />
                      </Button>
                    ) : (
                      <span className="text-sm font-medium">
                        <table.FlexRender header={header} />
                      </span>
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="text-center">
                No results.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => {
              const isExpanded = expandedRowId === row.id;
              return (
                <Fragment key={row.id}>
                  {!isExpanded ? (
                    <TableRow
                      className="cursor-pointer transition-all hover:bg-muted/50"
                      onClick={() => setExpandedRowId(row.id)}
                    >
                      {row.getAllCells().map((cell) => (
                        <TableCell key={cell.id}>
                          <table.FlexRender cell={cell} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ) : (
                    <TableRow
                      className="cursor-pointer bg-muted/50 hover:bg-muted/50"
                      onClick={() => setExpandedRowId(null)}
                    >
                      <TableCell colSpan={columns.length} className="p-6">
                        <div className="flex animate-in gap-8 duration-200 fade-in slide-in-from-top-2">
                          {row.original.coverUrl ? (
                            <img
                              src={row.original.coverUrl}
                              alt={row.original.title}
                              className="h-72 w-48 rounded-lg object-cover shadow-lg"
                            />
                          ) : (
                            <div className="flex h-72 w-48 items-center justify-center rounded-lg bg-muted text-muted-foreground shadow-lg">
                              <BookOpen className="size-12 opacity-40" />
                            </div>
                          )}
                          <div className="flex-1">
                            <ul className="m-0 list-none space-y-2 p-0 text-sm">
                              <li>
                                <span className="inline-block w-32 font-semibold text-foreground">
                                  Title:
                                </span>
                                <span className="text-muted-foreground">
                                  {row.original.title}
                                </span>
                              </li>
                              <li>
                                <span className="inline-block w-32 font-semibold text-foreground">
                                  Publisher:
                                </span>
                                <span className="text-muted-foreground">
                                  {row.original.publisher}
                                </span>
                              </li>
                              <li>
                                <span className="inline-block w-32 font-semibold text-foreground">
                                  Year:
                                </span>
                                <span className="text-muted-foreground">
                                  {row.original.year}
                                </span>
                              </li>
                              <li>
                                <span className="inline-block w-32 font-semibold text-foreground">
                                  Category:
                                </span>
                                <span className="text-muted-foreground">
                                  {row.original.categoryName}
                                </span>
                              </li>
                              <li>
                                <span className="inline-block w-32 font-semibold text-foreground">
                                  Edition:
                                </span>
                                <span className="text-muted-foreground">
                                  {row.original.edition}
                                </span>
                              </li>
                              <li>
                                <span className="inline-block w-32 font-semibold text-foreground">
                                  Total Copies:
                                </span>
                                <span className="text-muted-foreground">
                                  {row.original.totalCopies}
                                </span>
                              </li>
                              <li>
                                <span className="inline-block w-32 font-semibold text-foreground">
                                  Available Copies:
                                </span>
                                <span className="text-muted-foreground">
                                  {row.original.availableCopies}
                                </span>
                              </li>
                              <li>
                                <div className="flex gap-0">
                                  <span className="inline-block w-32 font-semibold text-foreground">
                                    Description:
                                  </span>
                                  <p className="max-w-2xl leading-relaxed text-muted-foreground">
                                    {row.original.description}
                                  </p>
                                </div>
                              </li>
                            </ul>
                            <div className="mt-6">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedRowId(null);
                                }}
                              >
                                Back to list
                              </Button>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })
          )}
        </TableBody>
      </Table>
      <div className="flex items-center justify-between py-4">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">Rows per page</p>
          <Select
            value={`${table.state.pagination.pageSize}`}
            onValueChange={(value) => table.setPageSize(Number(value))}
          >
            <SelectTrigger size="sm" className="w-17.5">
              <SelectValue placeholder={`${table.state.pagination.pageSize}`} />
            </SelectTrigger>
            <SelectContent side="top">
              {[5, 10, 20, 30, 40, 50].map((pageSize) => (
                <SelectItem key={pageSize} value={`${pageSize}`}>
                  {pageSize}
                </SelectItem>
              ))}
              <SelectItem value="Infinity">All</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex w-25 items-center justify-center text-sm font-medium">
          Page {table.state.pagination.pageIndex + 1} of{" "}
          {Math.max(1, table.getPageCount())}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="hidden size-8 lg:flex"
            onClick={() => table.firstPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <span className="sr-only">Go to first page</span>
            <ChevronsLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <span className="sr-only">Go to previous page</span>
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-8"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <span className="sr-only">Go to next page</span>
            <ChevronRight />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="hidden size-8 lg:flex"
            onClick={() => table.lastPage()}
            disabled={!table.getCanLastPage()}
          >
            <span className="sr-only">Go to last page</span>
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
