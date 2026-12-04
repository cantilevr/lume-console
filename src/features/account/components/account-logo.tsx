import type { Account } from "@/features/account/api/use-account";
import { LogoAvatar } from "@/ui/logo-avatar";

type Props = {
  account: Pick<Account, "name" | "logoUrl">;
};

export function AccountLogo({ account }: Props) {
  return <LogoAvatar src={account.logoUrl} fallback={initialsOf(account.name)} />;
}

export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}
