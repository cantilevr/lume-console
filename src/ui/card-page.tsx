import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";

type Header = {
  icon?: React.ReactNode;
  title: string;
  titleRef?: React.Ref<HTMLHeadingElement>;
  description: string;
};

type Props = (Header | { [K in keyof Header]?: never }) & {
  children: React.ReactNode;
  finePrint?: React.ReactNode;
  smallPrint?: React.ReactNode;
};

function CardPage({ icon, title, titleRef, description, children, finePrint, smallPrint }: Props) {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Card>
          {title !== undefined && (
            <CardHeader>
              <CardTitle className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
                {icon}
                <h1 ref={titleRef} tabIndex={-1} className="outline-none">
                  {title}
                </h1>
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          )}
          <CardContent>{children}</CardContent>
        </Card>
        {finePrint && (
          <p className="px-6 text-center text-xs text-balance text-muted-foreground">{finePrint}</p>
        )}
        {smallPrint && (
          <div className="px-6 text-center text-sm text-muted-foreground">{smallPrint}</div>
        )}
      </div>
    </main>
  );
}

export { CardPage };
