import { interestShare } from "@tokuly/core/news";
import { router } from "expo-router";
import { Flame, Heart, RotateCcw, ThumbsDown } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { ErrorNote, Section, Spinner } from "#/components/page";
import { errorMessage } from "#/lib/errors";
import { PullRefreshControl } from "#/lib/pull-refresh";
import { sticker, useTheme } from "#/lib/theme";
import {
  NS,
  useNewsTags,
  useNewsTrainingConsent,
  useResetInterests,
  useSetTrainingConsent,
} from "./data";
import { newsHref } from "./parts";

/**
 * `/news/interests`: what the recommendations are made of — the tags the
 * reader leans towards and away from, what is common right now — the
 * opt-in for training them, and starting them over.
 */
export function InterestsScreen() {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const tags = useNewsTags(30);
  const interests = tags.data?.interests ?? [];
  const avoided = tags.data?.avoided ?? [];
  const popular = tags.data?.popular ?? [];
  return (
    <ScrollView
      testID="news-interests"
      className="flex-1 bg-bg"
      contentContainerClassName="gap-6 px-4 pt-4 pb-12"
      refreshControl={<PullRefreshControl refresh={() => tags.refetch()} />}
    >
      <Text className="px-1 text-sm leading-5 text-ink-soft">{t("interests.lead")}</Text>
      {tags.isPending ? (
        <Spinner />
      ) : tags.isError ? (
        <ErrorNote>{errorMessage(tags.error, { namespace: NS })}</ErrorNote>
      ) : (
        <>
          <Group
            title={t("interests.liked")}
            icon={<Heart size={20} color={colors.pink} fill={colors.pink} />}
            empty={t("interests.likedEmpty")}
          >
            {interests.map((interest) => (
              <ScoreRow
                key={interest.tag}
                tag={interest.tag}
                score={interest.score}
                tone="bg-lime"
              />
            ))}
          </Group>
          <Group
            title={t("interests.avoided")}
            icon={<ThumbsDown size={20} color={colors.coral} />}
            empty={t("interests.avoidedEmpty")}
          >
            {avoided.map((interest) => (
              <ScoreRow
                key={interest.tag}
                tag={interest.tag}
                score={interest.score}
                tone="bg-coral"
              />
            ))}
          </Group>
          {popular.length > 0 && (
            <View className="gap-2">
              <View className="flex-row items-center gap-2 px-1">
                <Flame size={20} color={colors.coral} />
                <Text className="text-lg font-black text-ink">{t("interests.popular")}</Text>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {popular.map((entry) => (
                  <Pressable
                    key={entry.tag}
                    testID={`news-popular-${entry.tag}`}
                    accessibilityRole="link"
                    onPress={() => router.push(newsHref({ tag: entry.tag }) as never)}
                    className="h-9 max-w-full flex-row items-center gap-1.5 rounded-full bg-surface px-3.5"
                    style={sticker(colors, "sm")}
                  >
                    <Text numberOfLines={1} className="shrink text-sm font-bold text-ink">
                      #{entry.tag}
                    </Text>
                    <Text className="text-xs text-ink-faint">{entry.articleCount}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </>
      )}
      <TrainingConsent />
      <Reset />
    </ScrollView>
  );
}

/** Letting the reader's clicks train the recommendations: off until turned on, never offered to minors. */
function TrainingConsent() {
  const { t } = useTranslation(NS);
  const consent = useNewsTrainingConsent();
  const change = useSetTrainingConsent();
  if (!consent.data?.available) return null;
  return (
    <Section>
      <SwitchRow
        testID="news-training"
        label={t("interests.training")}
        hint={t("interests.trainingHint")}
        value={change.isPending ? (change.variables ?? consent.data.enabled) : consent.data.enabled}
        disabled={change.isPending}
        onChange={(enabled) => change.mutate(enabled)}
      />
    </Section>
  );
}

/** Starting the recommendations over, the reads too if asked, after a confirmation. */
function Reset() {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const [clearHistory, setClearHistory] = useState(false);
  const reset = useResetInterests();
  const confirm = () =>
    Alert.alert(t("interests.resetConfirmTitle"), t("interests.resetConfirmBody"), [
      { text: t("common:actions.cancel"), style: "cancel" },
      {
        text: t("interests.reset"),
        style: "destructive",
        onPress: () => reset.mutate(clearHistory),
      },
    ]);
  return (
    <View className="gap-3">
      <View className="px-1">
        <Text className="text-lg font-black text-ink">{t("interests.resetTitle")}</Text>
        <Text className="text-sm leading-5 text-ink-soft">{t("interests.resetLead")}</Text>
      </View>
      <Section>
        <SwitchRow
          testID="news-reset-history"
          label={t("interests.clearHistory")}
          hint={t("interests.clearHistoryHint")}
          value={clearHistory}
          onChange={setClearHistory}
        />
      </Section>
      <Button
        testID="news-reset"
        variant="secondary"
        icon={<RotateCcw size={16} color={colors.ink} />}
        loading={reset.isPending}
        onPress={confirm}
      >
        {t("interests.reset")}
      </Button>
    </View>
  );
}

function Group({
  title,
  icon,
  empty,
  children,
}: {
  title: string;
  icon: ReactNode;
  empty: string;
  children: ReactNode[];
}) {
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2 px-1">
        {icon}
        <Text className="text-lg font-black text-ink">{title}</Text>
      </View>
      {children.length === 0 ? (
        <Text className="px-1 text-sm leading-5 text-ink-soft">{empty}</Text>
      ) : (
        <View className="gap-1.5">{children}</View>
      )}
    </View>
  );
}

/** A tag with a bar for how strongly the reader leans towards (or away from) it. */
function ScoreRow({ tag, score, tone }: { tag: string; score: number; tone: string }) {
  const { t } = useTranslation(NS);
  const share = interestShare(score);
  return (
    <Pressable
      testID={`news-interest-${tag}`}
      accessibilityRole="link"
      accessibilityLabel={`#${tag} ${t("interests.strength", { percent: Math.round(share * 100) })}`}
      onPress={() => router.push(newsHref({ tag }) as never)}
      className="flex-row items-center gap-3 rounded-2xl border-2 border-line bg-surface px-3 py-2.5"
    >
      <Text numberOfLines={1} className="w-2/5 font-bold text-ink">
        #{tag}
      </Text>
      <View className="h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-surface-3">
        <View
          className={`h-full rounded-full ${tone}`}
          style={{ width: `${Math.max(6, share * 100)}%` }}
        />
      </View>
    </Pressable>
  );
}
