import type { Account } from "@/features/account/api/use-account";
import { LogoAvatar } from "@/ui/logo-avatar";

type Props = {
  account: Pick<Account, "name" | "logoUrl">;
  size?: "sm" | "md" | "lg" | "xl";
};

export function AccountLogo({ account, size }: Props) {
  return <LogoAvatar src={account.logoUrl} name={account.name} size={size} />;
}
