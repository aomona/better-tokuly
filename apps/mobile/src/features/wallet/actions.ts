import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { wallet } from "@tokuly/api";
import { rememberBalance, rememberPurchase, walletKeys } from "@tokuly/core/wallet";
import { errorMessage } from "#/lib/errors";
import { asAccount } from "./data";

/** The claim in the mutation cache of the account. */
const claimKey = [...walletKeys.dailyBonus, "claim"] as const;

/**
 * Claiming today's login bonus. One request is on its way at a time,
 * however often the button is tapped and on however many screens the wallet
 * is open: the claim lives in the mutation cache, where each of them finds
 * it. (The server grants one claim a day either way, but its refusal of a
 * second request would be shown over a claim that went through.) Coins are
 * never added up here: the balance is the one the answer carries, and after
 * a failure — which may be an answer lost to the background or a dropped
 * connection rather than a refusal — the bonus and the balance are read
 * again from the server, and nothing is shown as won.
 */
export function useClaimBonus(onWon: (coins: bigint) => void, onError: (message: string) => void) {
  const queryClient = useQueryClient();
  const claiming = useIsMutating({ mutationKey: claimKey }) > 0;
  const claim = useMutation({
    mutationKey: claimKey,
    mutationFn: () =>
      asAccount((account) => account.api.service(wallet.WalletService).claimDailyBonus({})),
    onSuccess: (response) => {
      if (!response) return;
      if (response.bonus) queryClient.setQueryData(walletKeys.dailyBonus, response.bonus);
      rememberBalance(queryClient, response.balance);
      onWon(response.coins);
    },
    onError: (error) => {
      onError(errorMessage(error, { namespace: "wallet" }));
      void queryClient.invalidateQueries({ queryKey: walletKeys.dailyBonus });
      void queryClient.invalidateQueries({ queryKey: walletKeys.balance });
    },
  });
  return {
    claim: () => {
      if (queryClient.isMutating({ mutationKey: claimKey }) === 0) claim.mutate();
    },
    claiming,
  };
}

/**
 * Choosing one's own monthly limit (`null` removes it, from 18 on). The
 * screen shows the limit the server answers with, never the one asked for.
 */
export function useSetSpendingLimit(
  onSaved: (limitYen: bigint | null) => void,
  onError: (message: string) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (limitYen: bigint | null) =>
      asAccount((account) =>
        account.api
          .service(wallet.WalletService)
          .setSpendingLimit({ limitYen: limitYen ?? undefined }),
      ),
    onSuccess: (response, limitYen) => {
      if (!response) return;
      if (response.limit) queryClient.setQueryData(walletKeys.spendingLimit, response.limit);
      onSaved(limitYen);
    },
    onError: (error) => onError(errorMessage(error, { namespace: "wallet" })),
  });
}

/**
 * Starting to buy one package. `idempotencyKey` belongs to the attempt, not
 * to the call: a retry after a lost answer returns the same purchase
 * instead of charging twice, so the screen makes a key once per attempt.
 * What the server answers (a purchase, the balance if it settled at once)
 * goes into the cache; the screen reads the purchase from there.
 */
export function useStartPurchase(
  onStarted: (purchase: wallet.Purchase) => void,
  onError: (message: string) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: { packageId: string; provider: string; idempotencyKey: string }) =>
      asAccount((account) => account.api.service(wallet.WalletService).startPurchase(request)),
    onSuccess: (response) => {
      if (!response?.purchase) return;
      rememberBalance(queryClient, response.balance);
      rememberPurchase(queryClient, response.purchase);
      onStarted(response.purchase);
    },
    onError: (error) => onError(errorMessage(error, { namespace: "wallet" })),
  });
}

/**
 * Asking the provider whether a purchase was paid (`providerProof` is what
 * the provider's SDK handed over, empty for a hosted page) and giving up on
 * one. Both write the answer to the cache; "still waiting" is told to the
 * person, who asked.
 */
export function usePurchaseActions(
  purchaseId: string,
  onStillPending: () => void,
  onError: (message: string) => void,
) {
  const queryClient = useQueryClient();
  const confirm = useMutation({
    mutationFn: (providerProof: string) =>
      asAccount((account) =>
        account.api.service(wallet.WalletService).confirmPurchase({ purchaseId, providerProof }),
      ),
    onSuccess: (response) => {
      if (!response) return;
      rememberPurchase(queryClient, response.purchase);
      rememberBalance(queryClient, response.balance);
    },
    onError: (error) => onError(errorMessage(error, { namespace: "wallet" })),
  });
  const cancel = useMutation({
    mutationFn: () =>
      asAccount((account) =>
        account.api.service(wallet.WalletService).cancelPurchase({ purchaseId }),
      ),
    onSuccess: (response) => {
      if (response) rememberPurchase(queryClient, response.purchase);
    },
    onError: (error) => onError(errorMessage(error, { namespace: "wallet" })),
  });
  return {
    confirm,
    cancel,
    /** The person asks: say so when the money has not arrived yet. */
    check: (providerProof = "") =>
      confirm.mutate(providerProof, {
        onSuccess: (response) => {
          if (response?.purchase?.status === wallet.PurchaseStatus.PENDING) onStillPending();
        },
      }),
  };
}
