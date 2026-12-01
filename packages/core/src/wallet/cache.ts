import type { InfiniteData, QueryClient, QueryKey } from "@tanstack/query-core";
import { wallet } from "@tokuly/api";
import { pushTo, reread } from "../query";
import { walletKeys } from "./keys";

/**
 * The wallet in the query cache, kept in step with answers and realtime
 * pushes (`docs/domains/realtime.md#client-contract`, rule 2): every change goes through
 * `pushTo`, so a list read in flight does not undo it, and what only has to
 * be read again is `reread`. Order is decided where it can be lost: the
 * balance by its `revision`, a purchase or a payout by how far along it is
 * (a status never goes back to an earlier stage).
 */

type Paged<T> = InfiniteData<T, string>;

/** Puts `next` under `key` through the journal (`update` decides); when nothing is loaded yet, it is what the cache holds. */
function pushOrSeed<T extends object>(
  queryClient: QueryClient,
  key: QueryKey,
  next: T,
  update: (known: T) => T,
): void {
  pushTo<T>(queryClient, key, update);
  if (queryClient.getQueryData(key) === undefined) queryClient.setQueryData(key, next);
}

/**
 * Stores a balance snapshot unless a newer one is already known. Snapshots
 * arrive from RPC responses and realtime pushes in any order; the one with
 * the highest revision is the truth.
 */
export function rememberBalance(
  queryClient: QueryClient,
  balance: wallet.Balance | undefined,
): void {
  if (!balance) return;
  pushOrSeed<wallet.Balance>(queryClient, walletKeys.balance, balance, (known) =>
    known.revision >= balance.revision ? known : balance,
  );
}

/** Puts a new movement at the top of every loaded history list it belongs to. */
export function rememberEntry(queryClient: QueryClient, entry: wallet.LedgerEntry): void {
  for (const account of [
    wallet.LedgerAccount.UNSPECIFIED,
    wallet.LedgerAccount.COINS,
    wallet.LedgerAccount.EARNINGS,
  ]) {
    const touches =
      account === wallet.LedgerAccount.UNSPECIFIED ||
      (account === wallet.LedgerAccount.COINS
        ? entry.coinsDelta !== 0n
        : entry.earningsDelta !== 0n);
    if (!touches) continue;
    pushTo<Paged<wallet.ListLedgerEntriesResponse>>(
      queryClient,
      walletKeys.ledger(account),
      (data) => {
        const first = data.pages[0];
        if (
          !first ||
          data.pages.some((page) => page.entries.some((known) => known.id === entry.id))
        )
          return data;
        return {
          ...data,
          pages: [{ ...first, entries: [entry, ...first.entries] }, ...data.pages.slice(1)],
        };
      },
    );
  }
}

const { PurchaseStatus: P, PayoutStatus: R } = wallet;

/**
 * How far along a purchase is: waiting for the payment, closed unpaid
 * (failed, cancelled, expired), or completed. Completed is last: a closed
 * purchase is asked about again and completes when the money was taken after
 * all (`ConfirmPurchase`, a late webhook), and a completed one never changes.
 */
const purchaseStage = (status: wallet.PurchaseStatus) =>
  status === P.UNSPECIFIED ? 0 : status === P.PENDING ? 1 : status === P.COMPLETED ? 3 : 2;

/** How far along a payout is: waiting for review, approved, or over. */
const payoutStage = (status: wallet.PayoutStatus) =>
  status === R.UNSPECIFIED ? 0 : status === R.PENDING ? 1 : status === R.APPROVED ? 2 : 3;

/** `next` over `known`, unless `known` is further along. */
function later<T extends { status: S }, S>(stage: (status: S) => number, known: T, next: T): T {
  return stage(known.status) > stage(next.status) ? known : next;
}

/** `item` in every page of a list (by ID), unless the listed one is further along; the same list when it is not there. */
function inPages<
  P extends Record<K, T[]>,
  K extends string,
  T extends { id: string; status: S },
  S,
>(data: Paged<P>, field: K, item: T, stage: (status: S) => number): Paged<P> {
  if (!data.pages.some((page) => page[field].some((known) => known.id === item.id))) return data;
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      [field]: page[field].map((known) =>
        known.id === item.id ? later(stage, known, item) : known,
      ),
    })),
  };
}

/** Whether a loaded page of the list under `key` holds `id` in `field`. */
function listed(queryClient: QueryClient, key: QueryKey, field: string, id: string): boolean {
  const data = queryClient.getQueryData<Paged<Record<string, { id: string }[]>>>(key);
  return Boolean(data?.pages.some((page) => page[field]?.some((known) => known.id === id)));
}

/** Stores the latest state of a purchase wherever it is cached. */
export function rememberPurchase(
  queryClient: QueryClient,
  purchase: wallet.Purchase | undefined,
): void {
  if (!purchase) return;
  pushOrSeed<wallet.Purchase>(queryClient, walletKeys.purchase(purchase.id), purchase, (known) =>
    later(purchaseStage, known, purchase),
  );
  const known = listed(queryClient, walletKeys.purchases, "purchases", purchase.id);
  pushTo<Paged<wallet.ListPurchasesResponse>>(queryClient, walletKeys.purchases, (data) =>
    inPages(data, "purchases", purchase, purchaseStage),
  );
  void reread(queryClient, [
    // A purchase the list has not seen yet: it loads again from the top.
    ...(known ? [] : [walletKeys.purchases]),
    // Started and completed purchases count against the monthly limit; failed ones stop counting.
    walletKeys.spendingLimit,
  ]);
}

/** Stores the latest state of one of the user's payout requests and refreshes what depends on it. */
export function rememberPayout(
  queryClient: QueryClient,
  payout: wallet.PayoutRequest | undefined,
): void {
  if (!payout) return;
  pushOrSeed<wallet.PayoutRequest>(queryClient, walletKeys.payout(payout.id), payout, (known) =>
    later(payoutStage, known, payout),
  );
  const known = listed(queryClient, walletKeys.payouts, "payouts", payout.id);
  pushTo<Paged<wallet.ListPayoutRequestsResponse>>(queryClient, walletKeys.payouts, (data) =>
    inPages(data, "payouts", payout, payoutStage),
  );
  // Available / locked earnings move with every status change.
  void reread(queryClient, [...(known ? [] : [walletKeys.payouts]), walletKeys.earnings]);
}

/** Applies one realtime wallet event to the query cache. */
export function applyWalletEvent(queryClient: QueryClient, event: wallet.WalletEvent): void {
  switch (event.event.case) {
    case "balanceChanged": {
      const { balance, entry } = event.event.value;
      rememberBalance(queryClient, balance);
      if (!entry) return;
      rememberEntry(queryClient, entry);
      // Coins sent to others (and their refunds) move this month's spending.
      if (entry.coinsDelta !== 0n) void reread(queryClient, [walletKeys.spendingLimit]);
      if (entry.earningsDelta !== 0n) void reread(queryClient, [walletKeys.earnings]);
      // Claimed on another device: the bonus card must stop offering it here.
      if (
        entry.reason === "daily_bonus" &&
        queryClient.getQueryData<wallet.DailyBonus>(walletKeys.dailyBonus)?.claimable
      ) {
        void reread(queryClient, [walletKeys.dailyBonus]);
      }
      return;
    }
    case "purchaseUpdated":
      rememberPurchase(queryClient, event.event.value);
      return;
    case "payoutUpdated":
      rememberPayout(queryClient, event.event.value);
      return;
    default:
      return;
  }
}
