import { Skeleton } from "@/ui/skeleton";
import { ToggleGroupSkeleton } from "@/ui/toggle-group";

type Props = {
  children: React.ReactNode;
};

export function FilterBar({ children }: Props) {
  return (
    <div
      data-slot="filter-bar"
      className="flex flex-wrap items-center gap-3 *:data-[slot=combobox]:w-44"
    >
      {children}
    </div>
  );
}

type SkeletonProps = {
  fields: number;
};

export function FilterBarSkeleton({ fields }: SkeletonProps) {
  return (
    <FilterBar>
      <ToggleGroupSkeleton />
      {Array.from({ length: fields }, (_, index) => (
        <Skeleton key={index} className="h-(--control-height) w-44" />
      ))}
    </FilterBar>
  );
}
