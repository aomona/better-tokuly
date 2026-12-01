import { toMillis, wallet } from "@tokuly/api";
import { compactDuration } from "@tokuly/core/format";
import { fitsLimit, formatCoins, formatMoney, packageYen } from "@tokuly/core/wallet";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { ReceiptText } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, ErrorNote, Page, Row, Section, Spinner } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { Tabs } from "#/components/tabs";
import { errorMessage } from "#/lib/errors";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { useStartPurchase } from "./actions";
import { usePackages, usePurchase, useSpendingLimit } from "./data";
import { coinText, Fact, LimitRow } from "./parts";
import {
  DEVELOPMENT_PROVIDER,
  DevelopmentNote,
  PurchaseProgress,
  providerName,
} from "./purchase-progress";

/** Badge label key and fill of a package. */
const BADGES: Partial<Record<wallet.PackageBadge, { key: string; fill: "pink" | "lime" | "sun" }>> =
  {
    [wallet.PackageBadge.POPULAR]: { key: "shop.badge.popular", fill: "pink" },
    [wallet.PackageBadge.BEST_VALUE]: { key: "shop.badge.bestValue", fill: "lime" },
    [wallet.PackageBadge.LIMITED]: { key: "shop.badge.limited", fill: "sun" },
  };

/**
 * `/wallet/buy`: the coin shop. The packages on sale as cards, the month's
 * spending limit (a package past what is left cannot be bought), the
 * provider to pay with when the server offers several, and the purchase
 * itself in a sheet.
 */
export function BuyScreen() {
  const { t } = useTranslation(["wallet", "common"]);
  const { colors } = useTheme();
  const packages = usePackages();
  const { data: limit } = useSpendingLimit();
  /** The provider the buyer picked; the server's first one until they choose. */
  const [chosen, setChosen] = useState<string | null>(null);
  /** The package being bought, with a count that makes every attempt a new sheet (and key). */
  const [buying, setBuying] = useState<{ pkg: wallet.CoinPackage; attempt: number } | null>(null);

  const providers = packages.data?.providers ?? [];
  const provider = chosen && providers.includes(chosen) ? chosen : (providers[0] ?? "");
  const buy = (pkg: wallet.CoinPackage) =>
    setBuying((previous) => ({ pkg, attempt: (previous?.attempt ?? 0) + 1 }));

  return (
    <Page testID="wallet-buy-screen" refresh={() => packages.refetch()}>
      {packages.isPending ? (
        <Spinner />
      ) : packages.isError ? (
        <>
          <ErrorNote>{errorMessage(packages.error, { namespace: "wallet" })}</ErrorNote>
          <Button variant="secondary" onPress={() => void packages.refetch()}>
            {t("common:actions.retry")}
          </Button>
        </>
      ) : providers.length === 0 ? (
        <EmptyState emoji="🏪" title={t("shop.closed")} body={t("shop.closedBody")} />
      ) : (
        <>
          <Text className="px-1 text-sm font-bold text-ink-soft">{t("shop.lead")}</Text>
          <LimitRow />
          {providers.length > 1 && (
            <View className="gap-2">
              <Text className="px-1 text-sm font-black text-ink-soft">{t("shop.payWith")}</Text>
              <Tabs
                testID="wallet-buy-providers"
                value={provider}
                onChange={setChosen}
                items={providers.map((name) => ({ value: name, label: providerName(name, t) }))}
              />
            </View>
          )}
          {provider === DEVELOPMENT_PROVIDER && <DevelopmentNote />}
          {packages.data.packages.length > 0 ? (
            <View className="flex-row flex-wrap gap-3 pt-3">
              {packages.data.packages.map((pkg) => (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  overLimit={!fitsLimit(limit ?? undefined, packageYen(pkg))}
                  onBuy={() => buy(pkg)}
                />
              ))}
            </View>
          ) : (
            <EmptyState emoji="📦" title={t("shop.empty")} body={t("shop.emptyBody")} />
          )}
        </>
      )}

      <Section>
        <Row
          testID="wallet-buy-purchases"
          icon={<ReceiptText size={20} color={colors.ink} />}
          label={t("shop.purchases")}
          onPress={() => router.push("/wallet/purchases")}
        />
      </Section>

      {buying && (
        <PurchaseSheet
          key={`${buying.pkg.id}-${buying.attempt}`}
          pkg={buying.pkg}
          provider={provider}
          onClose={() => setBuying(null)}
          onRetry={() => buy(buying.pkg)}
        />
      )}
    </Page>
  );
}

/** How many coins the pile on a card has: it grows with the package. */
function pileSize(coins: bigint): number {
  return coins >= 10_000n ? 5 : coins >= 3_000n ? 4 : coins >= 1_000n ? 3 : coins >= 500n ? 2 : 1;
}

/**
 * One package on the shelf; the whole card is the buy button. Past what is
 * left of the month's spending limit it cannot be bought (the server would
 * refuse it), and says so.
 */
function PackageCard({
  pkg,
  overLimit,
  onBuy,
}: {
  pkg: wallet.CoinPackage;
  overLimit: boolean;
  onBuy(): void;
}) {
  const { t, i18n } = useTranslation("wallet");
  const { colors } = useTheme();
  const badge = BADGES[pkg.badge];
  const endsAt = toMillis(pkg.availableUntil);
  const price = formatMoney(pkg.priceMinor, pkg.currency, i18n.language);
  return (
    <Pressable
      testID={`wallet-package-${pkg.id}`}
      accessibilityRole="button"
      accessibilityLabel={t("shop.packageLabel", {
        coins: formatCoins(pkg.coins + pkg.bonusCoins),
        price,
      })}
      disabled={overLimit}
      onPress={onBuy}
      className="min-h-52 w-[48%] items-center gap-2 rounded-card bg-surface px-3 pt-6 pb-3"
      style={[sticker(colors), overLimit && { opacity: 0.6 }]}
    >
      {badge && (
        <Text
          className="absolute -top-3 overflow-hidden rounded-full px-3 py-0.5 text-xs font-black"
          style={[
            { backgroundColor: colors[badge.fill], color: INK_ON_BRIGHT },
            sticker(colors, "sm"),
          ]}
        >
          {t(badge.key)}
        </Text>
      )}
      <Text className="text-3xl" accessibilityElementsHidden>
        {"🪙".repeat(pileSize(pkg.coins))}
      </Text>
      <Text className="text-2xl font-black text-ink">{formatCoins(pkg.coins)}</Text>
      {pkg.bonusCoins > 0n ? (
        <Text
          className="overflow-hidden rounded-full bg-lime px-2.5 py-0.5 text-xs font-black"
          style={{ color: INK_ON_BRIGHT }}
        >
          {t("shop.bonus", { coins: formatCoins(pkg.bonusCoins) })}
        </Text>
      ) : (
        <View className="h-6" />
      )}
      {endsAt > 0 && (
        <Text className="text-xs font-bold text-ink-soft">
          {t("shop.endsIn", {
            time: compactDuration(i18n.language, Math.max(0, endsAt - Date.now())),
          })}
        </Text>
      )}
      <View className="mt-auto h-10 w-full items-center justify-center rounded-full bg-brand">
        <Text className={`font-black ${overLimit ? "text-ink-soft" : "text-on-brand"}`}>
          {overLimit ? t("limit.overLimit") : price}
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * Buying one package: a confirmation, then the purchase wherever the
 * provider takes it. Mounted fresh for every attempt, which also gives each
 * attempt its own idempotency key (a retry after a lost answer returns the
 * same purchase instead of charging twice).
 */
function PurchaseSheet({
  pkg,
  provider,
  onClose,
  onRetry,
}: {
  pkg: wallet.CoinPackage;
  provider: string;
  onClose(): void;
  onRetry(): void;
}) {
  const { t, i18n } = useTranslation(["wallet", "common"]);
  const [idempotencyKey] = useState(() => randomUUID());
  const [purchaseId, setPurchaseId] = useState("");
  // Set at the tap itself: two taps before the next render both see `isPending` false.
  const sending = useRef(false);
  const purchase = usePurchase(purchaseId).data;
  const start = useStartPurchase(
    (started) => setPurchaseId(started.id),
    (message) => Alert.alert(message),
  );
  const development = provider === DEVELOPMENT_PROVIDER;
  const price = formatMoney(pkg.priceMinor, pkg.currency, i18n.language);
  const priceLine = development ? `${price}  ${t("shop.dialog.free")}` : price;
  const settled = purchase && purchase.status !== wallet.PurchaseStatus.PENDING;

  return (
    <Sheet visible onClose={onClose} dismissible={!start.isPending} testID="wallet-purchase-sheet">
      <View className="gap-4 px-3 pt-2 pb-4">
        <Text className="text-center text-lg font-black text-ink">{t("shop.dialog.title")}</Text>
        {purchase ? (
          <PurchaseProgress
            purchase={purchase}
            footer={
              purchase.status === wallet.PurchaseStatus.COMPLETED ? (
                <Button testID="wallet-purchase-done" block onPress={onClose}>
                  {t("common:actions.done")}
                </Button>
              ) : settled ? (
                <Button testID="wallet-purchase-retry" block onPress={onRetry}>
                  {t("purchase.actions.retry")}
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            <Text className="text-center text-sm text-ink-soft">{t("shop.dialog.lead")}</Text>
            <View className="rounded-2xl bg-surface-2 px-4">
              <Fact label={t("shop.dialog.coins")}>{coinText(pkg.coins)}</Fact>
              {pkg.bonusCoins > 0n && (
                <Fact label={t("shop.dialog.bonus")}>{coinText(pkg.bonusCoins, true)}</Fact>
              )}
              <Fact label={t("shop.dialog.total")}>{coinText(pkg.coins + pkg.bonusCoins)}</Fact>
              <Fact label={t("shop.dialog.price")}>{priceLine}</Fact>
              <Fact label={t("shop.dialog.provider")} last>
                {providerName(provider, t)}
              </Fact>
            </View>
            {development && <DevelopmentNote />}
            <View className="flex-row gap-2">
              <View className="flex-1">
                <Button
                  testID="wallet-purchase-dismiss"
                  variant="ghost"
                  block
                  disabled={start.isPending}
                  onPress={onClose}
                >
                  {t("common:actions.cancel")}
                </Button>
              </View>
              <View className="flex-[2]">
                <Button
                  testID="wallet-purchase-confirm"
                  block
                  loading={start.isPending}
                  onPress={() => {
                    // One request at a time; a second tap while it is out would repeat it.
                    if (sending.current) return;
                    sending.current = true;
                    start.mutate(
                      { packageId: pkg.id, provider, idempotencyKey },
                      { onSettled: () => (sending.current = false) },
                    );
                  }}
                >
                  {development
                    ? t("shop.dialog.confirmDevelopment")
                    : t("shop.dialog.confirm", { price })}
                </Button>
              </View>
            </View>
          </>
        )}
      </View>
    </Sheet>
  );
}
