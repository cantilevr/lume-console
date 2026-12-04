const key = "lume.lastAccount";

export function lastAccount() {
  return localStorage.getItem(key);
}

export function rememberLastAccount(accountId: string) {
  localStorage.setItem(key, accountId);
}

export function forgetLastAccount() {
  localStorage.removeItem(key);
}
