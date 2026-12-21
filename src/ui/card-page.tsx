import { cn } from "cn";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/ui/card";
import { Spinner } from "@/ui/spinner";

type Header = {
  icon?: React.ReactNode;
  title: string;
  titleRef?: React.Ref<HTMLHeadingElement>;
  description: string;
};

type Media = {
  media?: React.ReactNode;
  isMediaMuted?: boolean;
};

type Props = (Header | { [K in keyof Header]?: never }) &
  Media & {
    children?: React.ReactNode;
    isPending?: boolean;
    footer?: React.ReactNode;
    finePrint?: React.ReactNode;
    smallPrint?: React.ReactNode;
  };

function CardPage({
  icon,
  title,
  titleRef,
  description,
  media,
  isMediaMuted = false,
  children,
  isPending = false,
  footer,
  finePrint,
  smallPrint,
}: Props) {
  const heading = title !== undefined && (
    <>
      <CardTitle className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
        {icon}
        <h1 ref={titleRef} tabIndex={-1} className="outline-none">
          {title}
        </h1>
      </CardTitle>
      <CardDescription>{description}</CardDescription>
    </>
  );

  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Card className={cn(isPending && "min-h-64 items-center justify-center")}>
          {heading && (
            <CardHeader>
              {media ? (
                <div className="flex items-center gap-3">
                  <div
                    data-slot="card-page-media"
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted [&_svg]:size-5",
                      isMediaMuted && "text-muted-foreground",
                    )}
                  >
                    {media}
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">{heading}</div>
                </div>
              ) : (
                heading
              )}
            </CardHeader>
          )}
          {isPending && <Spinner className="size-6" />}
          {children !== undefined && <CardContent>{children}</CardContent>}
          {footer && <CardFooter className="gap-2 *:flex-1">{footer}</CardFooter>}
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
