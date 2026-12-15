import { Languages, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSignOutAndLeave } from "@/features/account";
import { useChangeMyLanguage, useMe } from "@/features/identity";
import { everyLanguage, type Language } from "@/platform/i18n/language";
import { legalUrl } from "@/platform/i18n/legal-url";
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
import {
  ShellIdentityButton,
  ShellMenuContent,
  ShellMenuExternalLink,
  ShellMenuIdentity,
} from "@/ui/shell-menu";

export function PersonMenu() {
  const { t, i18n } = useTranslation("shell");
  const { t: tPlatform } = useTranslation("platform");
  const me = useMe();
  const changeLanguage = useChangeMyLanguage();
  const signOut = useSignOutAndLeave();
  const language = i18n.resolvedLanguage as Language;
  const identity = {
    media: <LogoAvatar src={null} name={me.name} size="md" />,
    name: me.name,
    detail: me.email,
  };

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
              <DropdownMenuRadioGroup value={language}>
                {everyLanguage.map((language) => (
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
        <DropdownMenuGroup>
          <ShellMenuExternalLink href={legalUrl("terms", language)}>
            {t("terms")}
          </ShellMenuExternalLink>
          <ShellMenuExternalLink href={legalUrl("privacy", language)}>
            {t("privacy")}
          </ShellMenuExternalLink>
          <ShellMenuExternalLink href={legalUrl("data-processing-agreement", language)}>
            {t("dataProcessingAgreement")}
          </ShellMenuExternalLink>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut.run()}>
          <LogOut />
          {t("signOut")}
        </DropdownMenuItem>
      </ShellMenuContent>
    </DropdownMenu>
  );
}
