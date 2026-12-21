import { cn } from "cn";
import { Skeleton } from "@/ui/skeleton";

type Props = {
  title: string;
  titleRef?: React.Ref<HTMLHeadingElement>;
  image?: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
};

function PageHeader({ title, titleRef, image, description, badge, actions }: Props) {
  return (
    <div className="flex items-center gap-4">
      {image}
      <div className="flex flex-1 flex-col gap-1">
        <h1
          ref={titleRef}
          tabIndex={titleRef ? -1 : undefined}
          className="text-2xl font-semibold tracking-tight outline-none"
        >
          {title}
        </h1>
        {description && <div className="text-sm text-muted-foreground">{description}</div>}
        {badge && <div>{badge}</div>}
      </div>
      {actions && (
        <div className={cn("flex items-center gap-2", image === undefined && "self-start")}>
          {actions}
        </div>
      )}
    </div>
  );
}

type SkeletonProps = {
  hasImage?: boolean;
  line?: "text" | "control";
};

function PageHeaderSkeleton({ hasImage = false, line }: SkeletonProps) {
  return (
    <div className="flex items-center gap-4">
      {hasImage && <Skeleton className="size-16 rounded-lg" />}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-56" />
        {line === "text" && <Skeleton className="h-4 w-80" />}
        {line === "control" && <Skeleton className="h-(--control-height) w-80" />}
      </div>
    </div>
  );
}

export { PageHeader, PageHeaderSkeleton };
