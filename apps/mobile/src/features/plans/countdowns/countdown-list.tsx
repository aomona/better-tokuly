import { router } from "expo-router";
import { CalendarHeart, Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, Row, Section, Spinner } from "#/components/page";
import { webScreenHref } from "#/features/web/handoff";
import { useTheme } from "#/lib/theme";
import { useCountdowns } from "../data";
import { CountdownCard } from "./countdown-card";
import { CountdownSheet } from "./countdown-sheet";

/**
 * The "カウントダウン" tab: the viewer's countdowns and the ones friends
 * shared, two to a row, and the way to a new one. The "days since" counters
 * and friends' birthdays are on the web for now.
 */
export function CountdownList() {
  const { t } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const countdowns = useCountdowns();
  const [making, setMaking] = useState(false);
  const rows = pairs(countdowns.data ?? []);
  return (
    <View testID="countdown-list" className="gap-3">
      <Button
        testID="countdowns-new"
        icon={<Plus size={18} color={colors["on-brand"]} />}
        onPress={() => setMaking(true)}
      >
        {t("plans:countdown.newTitle")}
      </Button>
      {countdowns.isPending ? (
        <Spinner />
      ) : rows.length > 0 ? (
        rows.map(([left, right]) => (
          <View key={left.id} className="flex-row gap-3">
            <CountdownCard countdown={left} />
            {right ? <CountdownCard countdown={right} /> : <View className="flex-1" />}
          </View>
        ))
      ) : (
        <EmptyState
          emoji="⏳"
          title={t("plans:countdown.empty")}
          body={t("plans:countdown.emptyBody")}
        />
      )}
      <Section>
        <Row
          testID="plans-web-counters"
          icon={<CalendarHeart size={20} color={colors.ink} />}
          label={t("mobile:plans.countersOnWeb")}
          hint={t("mobile:plans.countersOnWebHint")}
          onPress={() => router.push(webScreenHref("/plans?tab=moments") as never)}
        />
      </Section>
      {making && (
        <CountdownSheet
          onClose={() => setMaking(false)}
          onSaved={(countdown) => router.push(`/plans/countdowns/${countdown.id}`)}
        />
      )}
    </View>
  );
}

function pairs<T>(items: T[]): [T, T | undefined][] {
  const rows: [T, T | undefined][] = [];
  for (let i = 0; i < items.length; i += 2) {
    const left = items[i];
    if (left) rows.push([left, items[i + 1]]);
  }
  return rows;
}
