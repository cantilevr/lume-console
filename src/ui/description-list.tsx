import { cn } from "cn";
import { Skeleton } from "@/ui/skeleton";

function DescriptionList({ children }: { children: React.ReactNode }) {
  return (
    <dl className="grid grid-cols-[10rem_1fr] gap-x-6 gap-y-4 border-t pt-6 text-sm">{children}</dl>
  );
}

type ItemProps = {
  term: string;
  children: React.ReactNode;
  isPlaceholder?: boolean;
};

function DescriptionItem({ term, children, isPlaceholder = false }: ItemProps) {
  return (
    <>
      <dt className="text-muted-foreground">{term}</dt>
      <dd
        className={cn(
          "flex flex-wrap items-center gap-2 tabular-nums",
          isPlaceholder && "text-muted-foreground",
        )}
      >
        {children}
      </dd>
    </>
  );
}

function DescriptionListSkeleton({ rows }: { rows: number }) {
  return (
    <div className="flex flex-col gap-4 border-t pt-6">
      {Array.from({ length: rows }, (_, row) => (
        <Skeleton key={row} className={cn("h-4", row % 2 === 0 ? "w-80" : "w-64")} />
      ))}
    </div>
  );
}

export { DescriptionItem, DescriptionList, DescriptionListSkeleton };
