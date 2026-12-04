import type { Permission } from "@cantilevr/lume-api-client";
import { useAccess } from "./use-access";

type Props = {
  action: { permission: Permission };
  children: React.ReactNode;
};

export function Can({ action, children }: Props) {
  const { can } = useAccess();
  return can(action.permission) ? children : null;
}
