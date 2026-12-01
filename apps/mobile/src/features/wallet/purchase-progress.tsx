import { toMillis, type wallet } from "@tokuly/api";
import { type CheckoutStep, checkoutStep, countdown, safeCheckoutUrl } from "@tokuly/core/wallet";
import * as WebBrowser from "expo-web-browser";
import { CircleCheck, CircleX, Clock3, FlaskConical, Hourglass } from "lucide-react-native";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, AppState, Text, View } from "react-native";
import { Button } from "#/components/button";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { usePurchaseActions } from "./actions";
import { coinText } from "./parts";

/** Name of the built-in provider that hands out coins without taking money. */
export const DEVELOPMENT_PROVIDER = "development";

/** A provider's name for people; the development provider says what it is. */
export function providerName(provider: string, t: (key: string) => string): string {
  if (provider === DEVELOPMENT_PROVIDER) return t("provider.development");
  return provider ? provider.charAt(0).toUpperCase() + provider.slice(1) : t("provider.unknown");
}

/** The `wallet:purchase.status.*` word of a step; waiting on a page or on the provider reads the same. */
const STATUS_WORD: Record<CheckoutStep, string> = {
  completed: "completed",
  redirect: "pending",
  waiting: "pending",
  failed: "failed",
  cancelled: "cancelled",
  expired: "expired",
};

/** A purchase's state as a small pill (lime when paid, sun while waiting, grey once it is over). */
export function PurchaseStatusChip({ purchase }: { purchase: wallet.Purchase }) {
  const { t } = useTranslation("wallet");
  const { colors } = useTheme();
  const step = checkoutStep(purchase);
  const word = STATUS_WORD[step];
  const done = step === "completed";
  const waiting = word === "pending";
  return (
    <Text
      testID={`wallet-purchase-${word}`}
      className="overflow-hidden rounded-full px-2.5 py-1 text-xs font-black"
      style={{
        backgroundColor: done ? colors.lime : waiting ? colors.sun : colors["surface-2"],
        color: done || waiting ? INK_ON_BRIGHT : colors["ink-soft"],
      }}
    >
      {t(`purchase.status.${word}`)}
    </Text>
  );
}

/** Marks a purchase made with the development provider: no money moved. */
export function DevelopmentNote() {
  const { t } = useTranslation("wallet");
  const { colors } = useTheme();
  return (
    <View
      testID="wallet-development-note"
      className="flex-row items-start gap-2 rounded-2xl border-2 border-dashed border-ink-faint bg-surface-2 px-3 py-2.5"
    >
      <FlaskConical size={16} color={colors["ink-soft"]} />
      <Text className="flex-1 text-sm font-bold text-ink-soft">
        {t("provider.developmentNote")}
      </Text>
    </View>
  );
}

/**
 * Where a purchase stands and what the buyer can do next: pay at the
 * provider, ask whether it arrived, give up, or enjoy the coins. Shown in
 * the shop's purchase sheet and on the purchase's own screen; `footer` is
 * the navigation under the state (close, back to the shop…).
 *
 * A provider with a hosted page gives `checkoutUrl`: it opens in the
 * system's browser tab, and when the person is back the provider is asked
 * at once whether the payment arrived (the provider's webhook may push the
 * answer first). A provider with an in-app purchase SDK (Google Play,
 * App Store) has no client in the app yet — the server has none either, only
 * the development provider and hosted pages — and would hand its receipt to
 * `check(proof)` from here.
 */
export function PurchaseProgress({
  purchase,
  footer,
}: {
  purchase: wallet.Purchase;
  footer?: ReactNode;
}) {
  const { t } = useTranslation("wallet");
  const { colors } = useTheme();
  const step = checkoutStep(purchase);
  const pending = step === "redirect" || step === "waiting";
  const { confirm, cancel, check } = usePurchaseActions(
    purchase.id,
    () => Alert.alert(t("purchase.toast.stillPending")),
    (message) => Alert.alert(message),
  );

  // Coming back to the app (or from the provider's page): ask whether the payment arrived.
  // One question at a time, whoever raised it.
  const asking = useRef(false);
  const ask = confirm.mutate;
  const askQuietly = () => {
    if (asking.current) return;
    asking.current = true;
    ask("", { onSettled: () => (asking.current = false) });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: `askQuietly` only reads refs and `ask`
  useEffect(() => {
    if (!pending) return;
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") askQuietly();
    });
    return () => listener.remove();
  }, [pending]);

  const checkoutUrl = safeCheckoutUrl(purchase.checkoutUrl);
  const openCheckout = async () => {
    if (!checkoutUrl) return;
    await WebBrowser.openBrowserAsync(checkoutUrl);
    askQuietly();
  };

  const total = purchase.coins + purchase.bonusCoins;
  const failed = step === "failed" || step === "cancelled" || step === "expired";
  return (
    <View testID="wallet-purchase-progress" className="items-center gap-3">
      {step === "completed" && (
        <>
          <View
            className="h-20 w-20 items-center justify-center rounded-full bg-lime"
            style={sticker(colors)}
          >
            <CircleCheck size={40} color={INK_ON_BRIGHT} />
          </View>
          <Text className="text-xl font-black text-ink">{t("purchase.completed.title")}</Text>
          <Text testID="wallet-purchase-total" className="text-3xl font-black text-ink">
            {coinText(total, true)}
          </Text>
          {purchase.provider === DEVELOPMENT_PROVIDER && <DevelopmentNote />}
        </>
      )}

      {pending && (
        <>
          <View
            className="h-20 w-20 items-center justify-center rounded-full bg-sun"
            style={sticker(colors)}
          >
            <Hourglass size={36} color={INK_ON_BRIGHT} />
          </View>
          <Text className="text-xl font-black text-ink">
            {t(step === "redirect" ? "purchase.redirect.title" : "purchase.waiting.title")}
          </Text>
          <Text className="px-2 text-center text-sm leading-5 text-ink-soft">
            {t(step === "redirect" ? "purchase.redirect.body" : "purchase.waiting.body", {
              provider: providerName(purchase.provider, t),
            })}
          </Text>
          <ExpiryNote purchase={purchase} />
          {checkoutUrl && (
            <Button testID="wallet-purchase-open" size="lg" onPress={() => void openCheckout()}>
              {t("purchase.actions.openCheckout")}
            </Button>
          )}
          <View className="flex-row flex-wrap justify-center gap-2">
            <Button
              testID="wallet-purchase-check"
              variant="secondary"
              loading={confirm.isPending}
              onPress={() => check()}
            >
              {t("purchase.actions.check")}
            </Button>
            <Button
              testID="wallet-purchase-cancel"
              variant="ghost"
              loading={cancel.isPending}
              onPress={() => cancel.mutate()}
            >
              {t("purchase.actions.cancel")}
            </Button>
          </View>
        </>
      )}

      {failed && (
        <>
          <View
            className="h-20 w-20 items-center justify-center rounded-full bg-surface-3"
            style={sticker(colors)}
          >
            {step === "expired" ? (
              <Clock3 size={36} color={colors.ink} />
            ) : (
              <CircleX size={36} color={colors.ink} />
            )}
          </View>
          <Text className="text-xl font-black text-ink">{t(`purchase.${step}.title`)}</Text>
          <Text className="px-2 text-center text-sm leading-5 text-ink-soft">
            {t(`purchase.${step}.body`)}
          </Text>
          {step === "failed" && purchase.failureReason !== "" && (
            <Text className="overflow-hidden rounded-full bg-surface-2 px-3 py-1 font-mono text-xs font-bold text-ink-soft">
              {purchase.failureReason}
            </Text>
          )}
          {/* A payment always wins: if money did leave the account, asking again turns this purchase into coins. */}
          <Button
            testID="wallet-purchase-paid-anyway"
            variant="ghost"
            size="sm"
            loading={confirm.isPending}
            onPress={() => check()}
          >
            {t("purchase.actions.paidAnyway")}
          </Button>
        </>
      )}

      {footer && <View className="mt-2 w-full gap-2">{footer}</View>}
    </View>
  );
}

/** The clock, a tick every thirty seconds: enough for "あと12分". */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** How long an unpaid purchase can still be paid. */
function ExpiryNote({ purchase }: { purchase: wallet.Purchase }) {
  const { t } = useTranslation("wallet");
  const now = useNow();
  const expiresAt = toMillis(purchase.expiresAt);
  if (!expiresAt || expiresAt <= now) return null;
  const left = countdown(expiresAt, now);
  return (
    <Text className="text-sm font-bold text-ink-soft">
      {left.hours > 0
        ? t("purchase.expiresInHours", { hours: left.hours, minutes: left.minutes })
        : t("purchase.expiresInMinutes", { minutes: left.minutes })}
    </Text>
  );
}
