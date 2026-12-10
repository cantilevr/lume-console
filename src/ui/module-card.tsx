import * as React from "react";
import { Button } from "@/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/ui/card";
import { Skeleton } from "@/ui/skeleton";

type Props = {
  icon: React.ReactNode;
  name: string;
  figures?: string;
  link: React.ReactNode;
};

function ModuleCard({ icon, name, figures, link }: Props) {
  return (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="flex items-center gap-2 [&_svg]:size-4">
          {icon}
          {name}
        </CardTitle>
        <CardDescription>
          {figures === undefined ? <Skeleton className="h-5 w-40" /> : figures}
        </CardDescription>
      </CardHeader>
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
      <CardFooter>
        <Skeleton className="h-(--control-height) w-28" />
      </CardFooter>
    </Card>
  );
}

export { ModuleCard, ModuleCardSkeleton };
