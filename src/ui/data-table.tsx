import { cn } from "cn";
import { Slot } from "radix-ui";
import * as React from "react";
import { Skeleton } from "@/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";

type Column<Row> = {
  key: string;
  header: string;
  cell: (row: Row) => React.ReactNode;
  align?: "start" | "end";
  isMuted?: boolean;
  isHeaderHidden?: boolean;
  isPlaceholder?: (row: Row) => boolean;
};

type Props<Row> = {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  media?: (row: Row) => React.ReactNode;
  rowLink?: (row: Row) => React.ReactElement<{ children?: React.ReactNode }>;
};

function DataTable<Row>({ columns, rows, rowKey, media, rowLink }: Props<Row>) {
  return (
    <Frame>
      <TableHeader>
        <TableRow>
          {media && <MediaHead />}
          {columns.map((column) => (
            <TableHead key={column.key} className={alignOf(column)}>
              {column.isHeaderHidden ? (
                <span className="sr-only">{column.header}</span>
              ) : (
                column.header
              )}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={rowKey(row)} className={cn(rowLink && "relative")}>
            {media && <TableCell className="w-14">{media(row)}</TableCell>}
            {columns.map((column, index) => (
              <TableCell
                key={column.key}
                className={cn(
                  alignOf(column),
                  index === 0 && "font-medium",
                  column.isMuted && "text-muted-foreground",
                  column.isPlaceholder?.(row) && "font-normal text-muted-foreground",
                )}
              >
                {index === 0 && rowLink ? (
                  <RowLink link={rowLink(row)}>{column.cell(row)}</RowLink>
                ) : (
                  column.cell(row)
                )}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Frame>
  );
}

type SkeletonProps = {
  columns: number;
  rows?: number;
  hasMedia?: boolean;
};

function DataTableSkeleton({ columns, rows = 5, hasMedia = false }: SkeletonProps) {
  const cells = Array.from({ length: columns }, (_, cell) => cell);

  return (
    <Frame>
      <TableHeader>
        <TableRow>
          {hasMedia && <MediaHead />}
          {cells.map((cell) => (
            <td key={cell} data-slot="data-table-skeleton-head" className="h-10 px-2">
              <Skeleton className="h-4 w-16" />
            </td>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: rows }, (_, row) => (
          <TableRow key={row}>
            {hasMedia && (
              <TableCell className="w-14">
                <Skeleton className="size-10" />
              </TableCell>
            )}
            {cells.map((cell) => (
              <TableCell key={cell}>
                <Skeleton className="h-5 w-24" />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div data-slot="data-table" className="overflow-hidden rounded-lg border">
      <Table className="tabular-nums">{children}</Table>
    </div>
  );
}

function MediaHead() {
  return <td data-slot="data-table-media-head" className="h-10 w-14 px-2" />;
}

type RowLinkProps = {
  link: React.ReactElement<{ children?: React.ReactNode }>;
  children: React.ReactNode;
};

function RowLink({ link, children }: RowLinkProps) {
  return (
    <Slot.Root className="outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset">
      {React.cloneElement(link, {}, children)}
    </Slot.Root>
  );
}

function alignOf<Row>(column: Column<Row>) {
  return cn(column.align === "end" && "text-end");
}

export { type Column, DataTable, DataTableSkeleton };
