import { ChevronsUpDown, ExternalLink } from "lucide-react";
import * as React from "react";
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from "@/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/ui/sidebar";

type IdentityProps = {
  media: React.ReactNode;
  name: string;
  detail?: string;
};

function Identity({ media, name, detail }: IdentityProps) {
  return (
    <>
      {media}
      <span className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{name}</span>
        {detail && <span className="truncate text-xs">{detail}</span>}
      </span>
    </>
  );
}

type IdentityButtonProps = IdentityProps &
  Omit<React.ComponentProps<typeof SidebarMenuButton>, "children" | "name" | "size"> & {
    opensMenu?: boolean;
  };

function ShellIdentityButton({
  media,
  name,
  detail,
  opensMenu = false,
  ...props
}: IdentityButtonProps) {
  return (
    <SidebarMenuButton
      size="lg"
      className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
      {...props}
    >
      <Identity media={media} name={name} detail={detail} />
      {opensMenu && <ChevronsUpDown className="ml-auto size-4" />}
    </SidebarMenuButton>
  );
}

function ShellIdentity(props: IdentityProps) {
  return (
    <div className="flex h-12 w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm group-data-[collapsible=icon]:size-(--control-height)! group-data-[collapsible=icon]:p-0!">
      <Identity {...props} />
    </div>
  );
}

function ShellMenuIdentity(props: IdentityProps) {
  return (
    <DropdownMenuLabel className="p-0 font-normal">
      <span className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
        <Identity {...props} />
      </span>
    </DropdownMenuLabel>
  );
}

type MenuContentProps = {
  align: "start" | "end";
  children: React.ReactNode;
};

function ShellMenuContent({ align, children }: MenuContentProps) {
  const { isMobile } = useSidebar();

  return (
    <DropdownMenuContent
      className="w-fit min-w-56"
      side={isMobile ? "bottom" : "right"}
      align={align}
      sideOffset={4}
    >
      {children}
    </DropdownMenuContent>
  );
}

function ShellMenuHeading({ children }: { children: string }) {
  return (
    <DropdownMenuLabel className="text-xs text-muted-foreground">{children}</DropdownMenuLabel>
  );
}

type MenuLinkProps = {
  icon: React.ReactNode;
  label: string;
  link: React.ReactElement<{ children?: React.ReactNode }>;
};

function ShellMenuLink({ icon, label, link }: MenuLinkProps) {
  return (
    <DropdownMenuItem asChild className="gap-2 p-2">
      {React.cloneElement(
        link,
        {},
        <>
          <span className="flex size-6 items-center justify-center rounded-md border bg-transparent">
            {icon}
          </span>
          <span className="font-medium text-muted-foreground">{label}</span>
        </>,
      )}
    </DropdownMenuItem>
  );
}

type MenuExternalLinkProps = {
  href: string;
  children: string;
};

function ShellMenuExternalLink({ href, children }: MenuExternalLinkProps) {
  return (
    <DropdownMenuItem asChild>
      <a href={href} target="_blank" rel="noreferrer">
        <ExternalLink />
        {children}
      </a>
    </DropdownMenuItem>
  );
}

export {
  ShellIdentity,
  ShellIdentityButton,
  ShellMenuContent,
  ShellMenuExternalLink,
  ShellMenuHeading,
  ShellMenuIdentity,
  ShellMenuLink,
};
