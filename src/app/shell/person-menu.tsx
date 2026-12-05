import { useNavigate } from "@tanstack/react-router";
import { Languages, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { forgetLastAccount } from "@/features/account";
import { useChangeMyLanguage, useMe, useSignOut } from "@/features/identity";
import { confirmLeaving } from "@/platform/forms/leaving";
import type { Language } from "@/platform/i18n/language";
import {
  DropdownMenu,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { LogoAvatar } from "@/ui/logo-avatar";
import { ShellIdentityButton, ShellMenuContent, ShellMenuIdentity } from "@/ui/shell-menu";

const languages: Language[] = ["pt", "en"];

export function PersonMenu() {
  const { t, i18n } = useTranslation("shell");
  const { t: tPlatform } = useTranslation("platform");
  const me = useMe();
  const changeLanguage = useChangeMyLanguage();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const identity = {
    media: <LogoAvatar src={null} name={me.name} size="md" />,
    name: me.name,
    detail: me.email,
  };

  async function onSignOut() {
    if (!(await confirmLeaving())) return;
    if (!(await signOut.run())) return;
    forgetLastAccount();
    await navigate({ to: "/sign-in", ignoreBlocker: true });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ShellIdentityButton {...identity} opensMenu />
      </DropdownMenuTrigger>
      <ShellMenuContent align="end">
        <ShellMenuIdentity {...identity} />
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Languages />
              {t("language")}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuRadioGroup value={i18n.resolvedLanguage}>
                {languages.map((language) => (
                  <DropdownMenuRadioItem
                    key={language}
                    value={language}
                    onSelect={() => void changeLanguage.run(language)}
                  >
                    {tPlatform(language)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void onSignOut()}>
          <LogOut />
          {t("signOut")}
        </DropdownMenuItem>
      </ShellMenuContent>
    </DropdownMenu>
  );
}
