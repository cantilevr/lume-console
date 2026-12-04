import { ChevronRight } from "lucide-react";
import * as React from "react";
import { Badge } from "@/ui/badge";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/ui/item";
import { Skeleton } from "@/ui/skeleton";

type Props = {
  title: string;
  description: string;
  children: React.ReactNode;
};

function ChoicePage({ title, description, children }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 pt-10">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}

function ChoicePageSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 pt-10">
      <Skeleton className="h-7 w-56" />
      {[0, 1, 2].map((row) => (
        <Skeleton key={row} className="h-16 w-full rounded-lg" />
      ))}
    </div>
  );
}

function ChoiceList({ children }: { children: React.ReactNode }) {
  return <ItemGroup className="gap-2">{children}</ItemGroup>;
}

type ChoiceProps = {
  link: React.ReactElement<{ children?: React.ReactNode }>;
  media: React.ReactNode;
  title: string;
  tags: string[];
};

function Choice({ link, media, title, tags }: ChoiceProps) {
  return (
    <div role="listitem">
      <Item variant="outline" asChild>
        {React.cloneElement(
          link,
          {},
          <>
            <ItemMedia>{media}</ItemMedia>
            <ItemContent>
              <ItemTitle>{title}</ItemTitle>
              {tags.length > 0 && (
                <ItemDescription className="flex gap-1.5">
                  {tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </ItemDescription>
              )}
            </ItemContent>
            <ItemActions>
              <ChevronRight className="size-4" />
            </ItemActions>
          </>,
        )}
      </Item>
    </div>
  );
}

export { Choice, ChoiceList, ChoicePage, ChoicePageSkeleton };
