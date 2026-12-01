import { type Account, currentAccount, isActive } from "./account";

/**
 * One write as the account signed in now (`send` is called at once, before
 * any await, so `api()` in it is that account's). Its answer — or its
 * refusal — belongs to that account: once another one took over it is
 * `undefined`, so nothing of it is shown under the next account (README,
 * "Accounts"). `send` may use the account's own captured API object.
 */
export async function asAccount<T>(send: (account: Account) => Promise<T>): Promise<T | undefined> {
  const account = currentAccount();
  if (!account) return undefined;
  try {
    const answer = await send(account);
    return isActive(account) ? answer : undefined;
  } catch (error) {
    if (isActive(account)) throw error;
    return undefined;
  }
}
