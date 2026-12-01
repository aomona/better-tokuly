import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { useTheme } from "#/lib/theme";
import { BirthdaysSection, CountersSection } from "../anniversaries/counters";
import { useCountdowns } from "../data";
import { CountdownCard } from "./countdown-card";
import { CountdownSheet } from "./countdown-sheet";

/**
 * The "カウントダウン" tab: the viewer's countdowns and the ones friends
 * shared, two to a row, and the way to a new one; then the "days since"
 * counters with friends and a partner, and friends' birthdays.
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
      <CountersSection />
      <BirthdaysSection />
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
