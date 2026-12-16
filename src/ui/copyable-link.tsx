import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/ui/button";
import { useCopied } from "@/ui/use-copied";
import { withoutScheme } from "@/ui/without-scheme";

type Props = {
  href: string;
  copy: string;
  copied: string;
  open: string;
};

// An address in a line of text, without the scheme, muted, then Copy and Open (a new tab) as icon
// buttons named by their labels; Copy says it's copied for 2 seconds.
function CopyableLink({ href, copy, copied, open }: Props) {
  const { isCopied, copy: copyHref } = useCopied(href);

  return (
    <span data-slot="copyable-link" className="flex flex-wrap items-center gap-1 text-sm">
      <span className="break-all text-muted-foreground">{withoutScheme(href)}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={isCopied ? copied : copy}
        onClick={() => void copyHref()}
      >
        {isCopied ? <Check /> : <Copy />}
      </Button>
      <Button variant="ghost" size="icon-sm" asChild>
        <a href={href} target="_blank" rel="noreferrer" aria-label={open}>
          <ExternalLink />
        </a>
      </Button>
    </span>
  );
}

export { CopyableLink };
