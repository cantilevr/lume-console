import { Skeleton } from "@/ui/skeleton";

type Props = {
  fields: number;
  hasImage?: boolean;
};

function FormSkeleton({ fields, hasImage = false }: Props) {
  return (
    <div className="flex flex-col gap-8">
      {hasImage && (
        <div className="flex items-center gap-4">
          <Skeleton className="size-20 rounded-lg" />
          <Skeleton className="h-9 w-40" />
        </div>
      )}
      <div className="flex flex-col gap-3">
        {Array.from({ length: fields }, (_, field) => (
          <div key={field} className="flex flex-col gap-3">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export { FormSkeleton };
