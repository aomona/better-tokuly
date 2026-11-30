import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ask, wallet } from "@tokuly/api";
import { askKeys, flameQueries, hintShortfall, localized, rememberFlame } from "@tokuly/core/ask";
import { formatCoins, walletQueries } from "@tokuly/core/wallet";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { Lightbulb, MoreHorizontal } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { useMe } from "#/features/session/store";
import { api } from "#/lib/api";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asAccount, boxClient, complimentClient } from "./data";
import { Age, MoreButton, showAskError } from "./parts";

const walletClient = () => api().service(wallet.WalletService);

/**
 * `/ask/flames`: もらった🔥. The compliment polls the viewer was picked in
 * (never by whom): how many, this week, the questions picked for most, the
 * friends with the most this week, and each flame with the hints bought
 * about its sender. Opening it is seeing them: the badge clears, the NEW
 * marks stay for this visit. The rules are `@tokuly/core/ask`'s, as on the
 * web.
 */
export function FlamesScreen() {
  const { t, i18n } = useTranslation("ask");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const me = useMe();
  const flames = useInfiniteQuery(flameQueries.flames(complimentClient));
  const summary = useQuery(flameQueries.summary(complimentClient)).data;
  const top = useQuery(flameQueries.top(complimentClient)).data;
  const list = flames.data?.pages.flatMap((page) => page.flames) ?? [];

  const unseen = summary?.unseen ?? 0;
  useEffect(() => {
    if (unseen <= 0) return;
    asAccount(() => complimentClient().markFlamesSeen({ all: true }))
      .then((answer) => {
        if (!answer) return;
        queryClient.setQueryData<ask.FlameSummary>(askKeys.flameSummary, (known) =>
          known ? { ...known, unseen: answer.unseen } : known,
        );
      })
      .catch(() => {});
  }, [unseen, queryClient]);

  if (flames.isPending) return <Spinner />;
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView testID="ask-flames" contentContainerClassName="gap-4 px-4 pt-4 pb-12">
        <View
          testID="flame-summary"
          className="gap-3 rounded-card bg-sun p-4"
          style={sticker(colors)}
        >
          <View className="flex-row">
            {[
              [t("flames.total"), `🔥${summary?.total ?? 0}`],
              [t("flames.thisWeek"), String(summary?.thisWeek ?? 0)],
            ].map(([label, value]) => (
              <View key={label} className="flex-1 items-center">
                <Text className="text-xs font-black" style={{ color: INK_ON_BRIGHT, opacity: 0.7 }}>
                  {label}
                </Text>
                <Text className="text-4xl font-black" style={{ color: INK_ON_BRIGHT }}>
                  {value}
                </Text>
              </View>
            ))}
          </View>
          {summary && summary.topQuestions.length > 0 && (
            <View className="gap-1.5 border-t-2 pt-3" style={{ borderColor: "rgba(23,18,43,0.2)" }}>
              <Text className="text-xs font-black" style={{ color: INK_ON_BRIGHT, opacity: 0.7 }}>
                {t("flames.top")}
              </Text>
              {summary.topQuestions.slice(0, 3).map((entry) => (
                <View key={entry.question?.id} className="flex-row items-center gap-2">
                  <Text>{entry.question?.emoji}</Text>
                  <Text
                    numberOfLines={1}
                    className="flex-1 text-sm font-black"
                    style={{ color: INK_ON_BRIGHT }}
                  >
                    {localized(entry.question?.text, i18n.language)}
                  </Text>
                  <Text
                    className="text-sm font-black"
                    style={{ color: INK_ON_BRIGHT, opacity: 0.7 }}
                  >
                    {t("flames.times", { count: entry.count })}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View className="gap-2">
          <Text className="px-1 text-lg font-black text-ink">{t("flames.ranking")}</Text>
          <Text className="px-1 text-xs text-ink-soft">{t("flames.rankingLead")}</Text>
          {!top ? (
            <Spinner />
          ) : top.entries.length === 0 ? (
            <Text className="rounded-card bg-surface px-4 py-6 text-center text-sm font-bold text-ink-soft">
              {`🏆 ${t("flames.rankingEmpty")}`}
            </Text>
          ) : (
            <View testID="flame-ranking" className="gap-1 rounded-card bg-surface p-2">
              {top.entries.map((entry) => {
                const isMe = entry.user?.id === me?.user?.id;
                return (
                  <View
                    key={entry.user?.id}
                    className={`flex-row items-center gap-3 rounded-2xl px-3 py-2 ${isMe ? "bg-brand-soft" : ""}`}
                  >
                    <Text className="w-7 text-center font-black text-ink">
                      {entry.rank <= 3 ? ["🥇", "🥈", "🥉"][entry.rank - 1] : String(entry.rank)}
                    </Text>
                    <Avatar user={entry.user} size="sm" />
                    <Text numberOfLines={1} className="flex-1 font-bold text-ink">
                      {isMe ? t("flames.you") : entry.user?.displayName}
                    </Text>
                    <Text className="font-black text-ink">{`🔥${entry.count}`}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        <View className="gap-3">
          <Text className="px-1 text-lg font-black text-ink">{t("flames.list")}</Text>
          {list.length === 0 ? (
            <EmptyState
              emoji="🕯️"
              title={t("flames.empty")}
              body={t("flames.emptyBody")}
              action={
                <Button testID="flames-play" onPress={() => router.push("/ask/polls")}>
                  {t("flames.play")}
                </Button>
              }
            />
          ) : (
            <>
              {list.map((flame) => (
                <FlameRow key={flame.id} flame={flame} />
              ))}
              <MoreButton query={flames} />
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** One flame: the question, NEW until seen, the hints bought, buying the next one, blocking its sender. */
function FlameRow({ flame }: { flame: ask.Flame }) {
  const { t, i18n } = useTranslation("ask");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [buying, setBuying] = useState(false);
  const [checking, setChecking] = useState(false);
  const block = () =>
    Alert.alert(t("inbox.confirmBlock.title"), t("inbox.confirmBlock.body"), [
      { text: t("common:actions.cancel"), style: "cancel" },
      {
        text: t("inbox.confirmBlock.confirm"),
        style: "destructive",
        onPress: () =>
          void asAccount(() =>
            boxClient().blockSender({ target: { case: "flameId", value: flame.id } }),
          )
            .then((answer) => {
              if (!answer) return;
              void queryClient.invalidateQueries({ queryKey: askKeys.blocks });
              Alert.alert(t("inbox.toast.blocked"));
            })
            .catch(showAskError),
      },
    ]);
  // The price confirmed is the one the server has now, not the one this list was loaded with.
  const openPurchase = async () => {
    setChecking(true);
    try {
      await queryClient.refetchQueries({ queryKey: askKeys.flames });
      setBuying(true);
    } finally {
      setChecking(false);
    }
  };
  return (
    <View
      testID="flame-row"
      className="gap-3 rounded-card bg-surface px-4 pt-3.5 pb-3"
      style={sticker(colors, "sm")}
    >
      <View className="flex-row items-start gap-3">
        <View className="size-12 items-center justify-center rounded-2xl border-2 border-ink bg-coral">
          <Text className="text-2xl">{flame.question?.emoji || "🔥"}</Text>
        </View>
        <View className="flex-1 gap-1">
          <Text className="font-black text-ink">
            {localized(flame.question?.text, i18n.language)}
          </Text>
          <View className="flex-row flex-wrap items-center gap-1.5">
            {!flame.seen && (
              <Text className="overflow-hidden rounded-full bg-pink px-2 py-0.5 text-[11px] font-black text-white">
                {t("flames.new")}
              </Text>
            )}
            <Text className="text-xs font-bold text-ink-soft">{t("flames.from")}</Text>
            <Age at={flame.createdAt} />
          </View>
        </View>
        <Pressable
          testID="flame-more"
          accessibilityRole="button"
          accessibilityLabel={t("flames.block")}
          onPress={block}
          className="size-9 items-center justify-center rounded-full"
        >
          <MoreHorizontal size={20} color={colors["ink-soft"]} />
        </Pressable>
      </View>
      {flame.hints.length > 0 && (
        <View testID="flame-hints" className="gap-1.5">
          {flame.hints.map((hint) => (
            <View
              key={hint.kind}
              className="flex-row items-center gap-2 rounded-2xl bg-brand-soft px-3 py-2"
            >
              <Lightbulb size={16} color={colors.brand} />
              <Text className="flex-1 text-sm font-bold text-ink">
                {localized(hint.text, i18n.language)}
              </Text>
            </View>
          ))}
        </View>
      )}
      <View className="flex-row items-center">
        {flame.nextHintPrice > 0n ? (
          <Button
            testID="flame-buy-hint"
            size="sm"
            variant="secondary"
            icon={<Lightbulb size={16} color={colors.ink} />}
            loading={checking}
            onPress={openPurchase}
          >
            {[t("flames.buyHint"), `🪙${formatCoins(flame.nextHintPrice)}`].join(" ")}
          </Button>
        ) : (
          <Text className="text-xs font-bold text-ink-faint">
            {flame.hints.length > 0 ? t("flames.allHints") : t("flames.noHints")}
          </Text>
        )}
      </View>
      <Sheet
        visible={buying && flame.nextHintPrice > 0n}
        onClose={() => setBuying(false)}
        testID="hint-purchase"
      >
        {buying && <HintPurchase flame={flame} onClose={() => setBuying(false)} />}
      </Sheet>
    </View>
  );
}

/** Confirms a hint: its price, the balance before and after; someone short is sent to the wallet. */
function HintPurchase({ flame, onClose }: { flame: ask.Flame; onClose(): void }) {
  const { t } = useTranslation("ask");
  const queryClient = useQueryClient();
  const balance = useQuery(walletQueries.balance(walletClient, queryClient));
  // One key per opened confirmation: a retried tap is charged once.
  const [key] = useState(randomUUID);
  const price = flame.nextHintPrice;
  const coins = balance.data?.coins;
  const short = coins === undefined ? 0n : hintShortfall(coins, price);
  const buy = useMutation({
    mutationFn: () =>
      asAccount(() => complimentClient().buyHint({ flameId: flame.id, idempotencyKey: key })),
    onSuccess: (answer) => {
      if (!answer) return;
      if (answer.flame) rememberFlame(queryClient, answer.flame);
      void balance.refetch();
      // What was actually charged: nothing when this purchase had gone through already.
      Alert.alert(
        answer.coinsSpent > 0n
          ? t("flames.purchase.boughtFor", { count: Number(answer.coinsSpent) })
          : t("flames.purchase.bought"),
      );
      onClose();
    },
    onError: (error) => {
      showAskError(error);
      void balance.refetch();
    },
  });
  const line = (label: string, value: string, testID: string) => (
    <View testID={testID} className="flex-row items-center justify-between">
      <Text className="text-sm font-bold text-ink">{label}</Text>
      <Text className="text-sm font-black text-ink">{value}</Text>
    </View>
  );
  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xl font-black text-ink">{t("flames.purchase.title")}</Text>
        <Text className="text-sm text-ink-soft">{t("flames.purchase.body")}</Text>
      </View>
      <View className="gap-2 rounded-2xl bg-surface-2 p-4">
        {line(`💡 ${t("flames.purchase.price")}`, `🪙${formatCoins(price)}`, "hint-price")}
        {coins !== undefined &&
          line(t("flames.purchase.balance"), `🪙${formatCoins(coins)}`, "hint-balance")}
        {coins !== undefined &&
          short === 0n &&
          line(t("flames.purchase.after"), `🪙${formatCoins(coins - price)}`, "hint-after")}
      </View>
      {short > 0n && (
        <Text
          testID="hint-short"
          accessibilityRole="alert"
          className="text-sm font-black text-danger"
        >
          {t("flames.purchase.short", { count: Number(short) })}
        </Text>
      )}
      {short > 0n ? (
        <Button
          testID="hint-to-wallet"
          block
          onPress={() => {
            onClose();
            router.push("/wallet");
          }}
        >
          {t("flames.purchase.toWallet")}
        </Button>
      ) : (
        <Button
          testID="hint-confirm"
          block
          loading={buy.isPending}
          disabled={coins === undefined}
          onPress={() => buy.mutate()}
        >
          {t("flames.purchase.confirm")}
        </Button>
      )}
    </View>
  );
}
