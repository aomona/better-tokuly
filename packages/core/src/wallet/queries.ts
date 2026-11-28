import type { QueryClient } from "@tanstack/query-core";
import { create, wallet } from "@tokuly/api";
import { type ClientSource, journal, nextCursor } from "../query";
import { walletKeys } from "./keys";

type Wallet = ClientSource<typeof wallet.WalletService>;

/**
 * Query options of the wallet. Each app adds its hooks around them. What
 * realtime changes reads through the journal (`pushTo` in `./cache`).
 */
export const walletQueries = {
  /**
   * The balance as the server has it. The answer still loses against a newer
   * snapshot pushed while it was on its way (`rememberBalance`).
   */
  balance: (client: Wallet, queryClient: QueryClient) => ({
    queryKey: walletKeys.balance,
    queryFn: async ({ signal }: { signal: AbortSignal }): Promise<wallet.Balance> => {
      const fetched =
        (await client().getBalance({}, { signal })).balance ?? create(wallet.BalanceSchema);
      const known = queryClient.getQueryData<wallet.Balance>(walletKeys.balance);
      return known && known.revision > fetched.revision ? known : fetched;
    },
    persister: journal,
  }),

  /** The history of one balance (`UNSPECIFIED` = both), newest first, page by page. */
  ledger: (client: Wallet, account: wallet.LedgerAccount, pageSize: number) => ({
    queryKey: walletKeys.ledger(account),
    queryFn: ({ pageParam, signal }: { pageParam: string; signal: AbortSignal }) =>
      client().listLedgerEntries(
        { account, page: { limit: pageSize, cursor: pageParam } },
        { signal },
      ),
    initialPageParam: "",
    getNextPageParam: nextCursor,
    persister: journal,
  }),

  /** The daily login bonus; `null` where the server has none. */
  dailyBonus: (client: Wallet) => ({
    queryKey: walletKeys.dailyBonus,
    queryFn: async () => (await client().getDailyBonus({})).bonus ?? null,
  }),

  /** The monthly spending limit and this month's spending; `null` if the server sent none. */
  spendingLimit: (client: Wallet) => ({
    queryKey: walletKeys.spendingLimit,
    queryFn: async () => (await client().getSpendingLimit({})).limit ?? null,
  }),

  /**
   * One purchase of the caller; `null` when there is none. Its status is
   * pushed (`rememberPurchase`): a read in flight does not take it back.
   */
  purchase: (client: Wallet, purchaseId: string) => ({
    queryKey: walletKeys.purchase(purchaseId),
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      (await client().getPurchase({ purchaseId }, { signal })).purchase ?? null,
    persister: journal,
  }),

  /** The caller's purchases, newest first, page by page. */
  purchases: (client: Wallet, pageSize: number) => ({
    queryKey: walletKeys.purchases,
    queryFn: ({ pageParam, signal }: { pageParam: string; signal: AbortSignal }) =>
      client().listPurchases({ page: { limit: pageSize, cursor: pageParam } }, { signal }),
    initialPageParam: "",
    getNextPageParam: nextCursor,
    persister: journal,
  }),
};
