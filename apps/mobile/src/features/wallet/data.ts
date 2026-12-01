import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { wallet } from "@tokuly/api";
import { uniqueById, walletKeys, walletQueries } from "@tokuly/core/wallet";
import { asAccount } from "#/features/session/as-account";
import { api } from "#/lib/api";

export { asAccount };

/**
 * The wallet in the query cache. Keys, query options and cache edits are
 * `@tokuly/core/wallet`; this file wires them to the phone's API client
 * (`api()` when called: whoever is signed in now). The cache belongs to one
 * account: a switch starts the signed-in tree over with an empty one.
 */
export const walletClient = () => api().service(wallet.WalletService);

/** Rows per page of the wallet's lists. */
export const PAGE_SIZE = 30;

/** The balance as the server has it, kept current by pushes (`background.tsx`). */
export function useBalance() {
  const queryClient = useQueryClient();
  return useQuery(walletQueries.balance(walletClient, queryClient));
}

/** The history of one balance (`UNSPECIFIED` = both), newest first, without duplicates. */
export function useLedger(account: wallet.LedgerAccount) {
  const query = useInfiniteQuery(walletQueries.ledger(walletClient, account, PAGE_SIZE));
  const entries = uniqueById(query.data?.pages.flatMap((page) => page.entries) ?? []);
  return { ...query, entries };
}

export const useDailyBonus = () => useQuery(walletQueries.dailyBonus(walletClient));

/** The monthly spending limit and this month's spending. */
export const useSpendingLimit = () => useQuery(walletQueries.spendingLimit(walletClient));

/** The coin packages on sale and the payment providers of this server (the first is the default). */
export const usePackages = () =>
  useQuery({
    queryKey: walletKeys.packages,
    queryFn: () => walletClient().listCoinPackages({}),
  });

/** One purchase of the account; `null` when there is none. Its status is pushed. */
export const usePurchase = (purchaseId: string) =>
  useQuery({ ...walletQueries.purchase(walletClient, purchaseId), enabled: purchaseId !== "" });

export function usePurchases() {
  const query = useInfiniteQuery(walletQueries.purchases(walletClient, PAGE_SIZE));
  const purchases = uniqueById(query.data?.pages.flatMap((page) => page.purchases) ?? []);
  return { ...query, purchases };
}
