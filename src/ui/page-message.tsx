import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/ui/empty";

type Props = {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  fillsScreen?: boolean;
  isPageTitle?: boolean;
};

function PageMessage({ fillsScreen = false, isPageTitle = false, ...message }: Props) {
  if (!fillsScreen) return <Message {...message} heading={isPageTitle ? "h1" : "h2"} />;

  return (
    <main className="flex min-h-svh">
      <Message {...message} heading="h1" />
    </main>
  );
}

type MessageProps = Omit<Props, "fillsScreen"> & {
  heading: "h1" | "h2";
};

function Message({ icon, title, description, action, footer, heading: Heading }: MessageProps) {
  return (
    <Empty className="h-full">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>
          <Heading>{title}</Heading>
        </EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {(action || footer) && (
        <EmptyContent>
          {action}
          {footer}
        </EmptyContent>
      )}
    </Empty>
  );
}

export { PageMessage };
