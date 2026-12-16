import * as React from "react";
import { Button } from "@/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader } from "@/ui/card";
import { Skeleton } from "@/ui/skeleton";

type Props = {
  icon: React.ReactNode;
  name: string;
  figures?: string;
  line?: React.ReactNode;
  link: React.ReactNode;
  action?: React.ReactNode;
};

function ModuleCard({ icon, name, figures, line, link, action }: Props) {
  return (
    <Card className="max-w-md">
      <CardHeader>
        <h2
          data-slot="card-title"
          className="flex items-center gap-2 text-base leading-snug font-medium [&_svg]:size-4"
        >
          {icon}
          {name}
        </h2>
        <CardDescription>
          {figures === undefined ? <Skeleton className="h-5 w-40" /> : figures}
        </CardDescription>
        {action && (
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              {action}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      {line && <CardContent className="text-sm text-muted-foreground">{line}</CardContent>}
      <CardFooter>
        <Button variant="outline" size="sm" asChild>
          {link}
        </Button>
      </CardFooter>
    </Card>
  );
}

function ModuleCardSkeleton() {
  return (
    <Card className="max-w-md">
      <CardHeader>
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-5 w-40" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-(--control-height) w-64" />
      </CardContent>
      <CardFooter>
        <Skeleton className="h-(--control-height) w-28" />
      </CardFooter>
    </Card>
  );
}

export { ModuleCard, ModuleCardSkeleton };
