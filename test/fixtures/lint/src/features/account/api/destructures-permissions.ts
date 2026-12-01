type Account = { permissions: string[] };

export function canEdit({ permissions }: Account) {
  return permissions.includes("account.edit");
}
