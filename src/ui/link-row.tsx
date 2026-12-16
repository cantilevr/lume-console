import { Check, CircleAlert, Copy, ExternalLink } from "lucide-react";
import type * as React from "react";
import { Alert, AlertDescription } from "@/ui/alert";
import { Button } from "@/ui/button";
import { useCopied } from "@/ui/use-copied";

type Actions = {
  copy: string;
  copied: string;
  open: string;
};

type Notice = {
  message: string;
  action?: React.ReactNode;
};

type Props = {
  name: string;
  href: string;
  actions?: Actions;
  notice?: Notice;
};

// A bordered row: a name, its address under it, without the scheme, and, with actions, Copy and
// Open (a new tab); a notice under them, with its action, when there's one.
function LinkRow({ name, href, actions, notice }: Props) {
  return (
    <div data-slot="link-row" className="flex flex-col gap-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-medium">{name}</span>
          <span className="text-sm break-all text-muted-foreground">{withoutScheme(href)}</span>
        </div>
        {actions && <LinkRowActions href={href} actions={actions} />}
      </div>
      {notice && (
        <Alert className="mt-2">
          <CircleAlert />
          <AlertDescription className="flex flex-col items-start gap-2">
            {notice.message}
            {notice.action && (
              <Button variant="outline" size="sm" asChild>
                {notice.action}
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}

function LinkRowActions({ href, actions }: { href: string; actions: Actions }) {
  const { isCopied, copy } = useCopied(href);

  return (
    <div className="flex gap-1">
      <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
        {isCopied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
        {isCopied ? actions.copied : actions.copy}
      </Button>
      <Button variant="outline" size="sm" asChild>
        <a href={href} target="_blank" rel="noreferrer">
          <ExternalLink data-icon="inline-start" />
          {actions.open}
        </a>
      </Button>
    </div>
  );
}

function withoutScheme(href: string) {
  return href.replace(/^https?:\/\//, "");
}

export { LinkRow };
