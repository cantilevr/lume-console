import { ChevronRight } from "lucide-react";
import * as React from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/ui/collapsible";
import { Separator } from "@/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/ui/sidebar";
import { TooltipProvider } from "@/ui/tooltip";

type Props = {
  header: React.ReactNode;
  nav: React.ReactNode;
  footer: React.ReactNode;
  topBar: React.ReactNode;
  toggleLabel: string;
  sidebarLabel: string;
  placeKey: string;
  children: React.ReactNode;
};

function AppShell({
  header,
  nav,
  footer,
  topBar,
  toggleLabel,
  sidebarLabel,
  placeKey,
  children,
}: Props) {
  const [startsOpen] = React.useState(isOpenAtFirst);

  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider defaultOpen={startsOpen}>
        <ClosesOnPhoneWhenMoving placeKey={placeKey} />
        <Sidebar collapsible="icon" role="navigation" label={sidebarLabel}>
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>{header}</SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>{nav}</SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>{footer}</SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail aria-label={toggleLabel} title={toggleLabel} />
        </Sidebar>
        <SidebarInset>
          <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" aria-label={toggleLabel} />
              <Separator
                orientation="vertical"
                className="mr-2 data-vertical:h-4 data-vertical:self-auto"
              />
              {topBar}
            </div>
          </header>
          <div className="flex flex-1 flex-col gap-4 overflow-auto p-4 pt-0">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}

function ClosesOnPhoneWhenMoving({ placeKey }: { placeKey: string }) {
  const { setOpenMobile } = useSidebar();

  React.useEffect(() => setOpenMobile(false), [placeKey, setOpenMobile]);

  return null;
}

function isOpenAtFirst() {
  const kept = /(?:^|;\s*)sidebar_state=(true|false)/.exec(document.cookie)?.[1];
  if (kept) return kept === "true";
  return document.documentElement.dataset.pointer !== "touch";
}

type Link = React.ReactElement<{ children?: React.ReactNode }>;

type NavLinkProps = {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  link: Link;
};

function ShellNavLink({ icon, label, isActive, link }: NavLinkProps) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild tooltip={label} isActive={isActive}>
        {React.cloneElement(
          link,
          {},
          <>
            {icon}
            <span>{label}</span>
          </>,
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

type NavSectionProps = {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
};

function ShellNavSection({ icon, label, children }: NavSectionProps) {
  return (
    <Collapsible asChild defaultOpen className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={label}>
            {icon}
            <span className="truncate">{label}</span>
            <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>{children}</SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

type NavSubLinkProps = {
  label: string;
  isActive: boolean;
  link: Link;
};

function ShellNavSubLink({ label, isActive, link }: NavSubLinkProps) {
  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton asChild isActive={isActive}>
        {React.cloneElement(link, {}, <span>{label}</span>)}
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
}

export { AppShell, ShellNavLink, ShellNavSection, ShellNavSubLink };
