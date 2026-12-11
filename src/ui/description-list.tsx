import { cn } from "cn";
import { Skeleton } from "@/ui/skeleton";

type ListProps = {
  children: React.ReactNode;
  hasDivider?: boolean;
};

function DescriptionList({ children, hasDivider = false }: ListProps) {
  return (
    <dl
      className={cn(
        "grid grid-cols-[10rem_1fr] gap-x-6 gap-y-4 text-sm",
        hasDivider && "border-t pt-6",
      )}
    >
      {children}
    </dl>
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

function DescriptionLines({ lines }: { lines: string[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {lines.map((line, index) => (
        <li key={index}>{line}</li>
      ))}
    </ul>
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

export { DescriptionItem, DescriptionLines, DescriptionList, DescriptionListSkeleton };
