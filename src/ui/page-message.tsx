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
};

function PageMessage({ fillsScreen = false, ...message }: Props) {
  if (!fillsScreen) return <Message {...message} />;
  return (
    <main className="flex min-h-svh">
      <Message {...message} />
    </main>
  );
}

function Message({ icon, title, description, action, footer }: Omit<Props, "fillsScreen">) {
  return (
    <Empty className="h-full">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>
          <h1>{title}</h1>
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
