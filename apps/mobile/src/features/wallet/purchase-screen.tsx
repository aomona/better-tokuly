import { toDate, wallet } from "@tokuly/api";
import { formatMoney } from "@tokuly/core/wallet";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, Page, Spinner } from "#/components/page";
import { usePurchaseActions } from "./actions";
import { usePurchase } from "./data";
import { coinText, Fact } from "./parts";
import {
  DEVELOPMENT_PROVIDER,
  PurchaseProgress,
  PurchaseStatusChip,
  providerName,
} from "./purchase-progress";

/**
 * `/wallet/purchases/<id>`: one purchase, its state, what to do next and the
 * receipt. A hosted checkout sends the buyer back to this address (the
 * app opens it for an https server, `links.ts`), optionally with `proof`,
 * whatever the provider hands over as proof of payment; an unpaid purchase
 * is therefore checked with the provider once, as soon as the screen opens.
 */
export function PurchaseScreen({ purchaseId, proof }: { purchaseId: string; proof?: string }) {
  const { t, i18n } = useTranslation("wallet");
  const { data: purchase, isPending } = usePurchase(purchaseId);
  const { confirm } = usePurchaseActions(
    purchaseId,
    () => {},
    (message) => Alert.alert(message),
  );

  const unpaid = purchase?.status === wallet.PurchaseStatus.PENDING;
  const asked = useRef(false);
  const ask = confirm.mutate;
  useEffect(() => {
    if (!unpaid || asked.current) return;
    asked.current = true;
    ask(proof ?? "");
  }, [unpaid, proof, ask]);

  const price = purchase
    ? [
        formatMoney(purchase.priceMinor, purchase.currency, i18n.language),
        purchase.provider === DEVELOPMENT_PROVIDER ? t("purchases.receipt.notCharged") : "",
      ]
        .join(" ")
        .trim()
    : "";
  const format = (value: Date | undefined) =>
    value?.toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" }) ?? "";
  return (
    <Page testID="wallet-purchase-screen">
      {isPending ? (
        <Spinner />
      ) : !purchase ? (
        <EmptyState
          emoji="🧾"
          title={t("purchases.notFound")}
          action={
            <Button variant="secondary" onPress={() => router.replace("/wallet/purchases")}>
              {t("purchases.title")}
            </Button>
          }
        />
      ) : (
        <>
          <View className="rounded-card bg-surface p-5">
            <PurchaseProgress
              purchase={purchase}
              footer={
                purchase.status === wallet.PurchaseStatus.COMPLETED ? (
                  <Button variant="secondary" block onPress={() => router.replace("/wallet")}>
                    {t("purchases.toWallet")}
                  </Button>
                ) : purchase.status === wallet.PurchaseStatus.PENDING ? null : (
                  <Button block onPress={() => router.replace("/wallet/buy")}>
                    {t("purchases.toShop")}
                  </Button>
                )
              }
            />
          </View>
          <View className="rounded-card bg-surface px-4" testID="wallet-purchase-receipt">
            <Fact label={t("purchases.receipt.status")}>
              <PurchaseStatusChip purchase={purchase} />
            </Fact>
            <Fact label={t("purchases.receipt.coins")}>{coinText(purchase.coins)}</Fact>
            {purchase.bonusCoins > 0n && (
              <Fact label={t("purchases.receipt.bonus")}>
                {coinText(purchase.bonusCoins, true)}
              </Fact>
            )}
            <Fact label={t("purchases.receipt.price")}>{price}</Fact>
            <Fact label={t("purchases.receipt.provider")}>
              {providerName(purchase.provider, t)}
            </Fact>
            <Fact label={t("purchases.receipt.created")}>{format(toDate(purchase.createdAt))}</Fact>
            {purchase.completedAt && (
              <Fact label={t("purchases.receipt.completed")}>
                {format(toDate(purchase.completedAt))}
              </Fact>
            )}
            <Fact label={t("purchases.receipt.id")} last>
              {purchase.id}
            </Fact>
          </View>
        </>
      )}
    </Page>
  );
}
