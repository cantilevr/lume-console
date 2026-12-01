type Account = { permissions: string[] };

export function permissionsOf(account: Account) {
  return account.permissions;
}
