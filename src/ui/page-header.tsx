import { Skeleton } from "@/ui/skeleton";

type Props = {
  title: string;
  image?: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
};

function PageHeader({ title, image, description, actions }: Props) {
  return (
    <div className="flex items-center gap-4">
      {image}
      <div className="flex flex-1 flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

function PageHeaderSkeleton({ hasImage = false }: { hasImage?: boolean }) {
  return (
    <div className="flex items-center gap-4">
      {hasImage && <Skeleton className="size-16 rounded-lg" />}
      <Skeleton className="h-7 w-56" />
    </div>
  );
}

export { PageHeader, PageHeaderSkeleton };
