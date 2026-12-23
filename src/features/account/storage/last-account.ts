const KEY = "lume.lastAccount";

export function lastAccount() {
  return localStorage.getItem(KEY);
}

export function rememberLastAccount(accountId: string) {
  localStorage.setItem(KEY, accountId);
}

export function forgetLastAccount() {
  localStorage.removeItem(KEY);
}
