type Account = { permissions: string[] };

export function canEdit(account: Account) {
  return account.permissions.includes("account.edit");
}
