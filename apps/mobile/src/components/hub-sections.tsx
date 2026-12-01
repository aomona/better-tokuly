import { inkOnBright } from "@tokuly/core/tokens";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { CountBadge } from "#/components/page";
import { sticker, useTheme } from "#/lib/theme";
import { useBadges } from "#/seams/badges";
import { HUB_SECTION_ENTRIES, type HubEntry } from "#/seams/hub";

/**
 * The hub: every area without a tab, under the web hub's section titles,
 * two tiles a row, each with its icon and what waits behind it.
 */
export function HubSections() {
  const { t } = useTranslation("common");
  const badges = useBadges();
  return (
    <View className="gap-6" testID="hub">
      {HUB_SECTION_ENTRIES.map((section) => (
        <View key={section.id} className="gap-2.5">
          <Text accessibilityRole="header" className="px-1 text-lg font-black text-ink">
            {t(`hub.sections.${section.id}`)}
          </Text>
          <View className="flex-row flex-wrap gap-2.5">
            {section.entries.map((entry) => (
              <Tile
                key={entry.id}
                entry={entry}
                badge={entry.badge ? badges[entry.badge] : undefined}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function Tile({ entry, badge }: { entry: HubEntry; badge?: number }) {
  const { colors } = useTheme();
  const Icon = entry.icon;
  const label = entry.label();
  return (
    <Pressable
      testID={`me-${entry.id}`}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label} ${badge}` : label}
      onPress={() => router.push(entry.href)}
      // Two a row: half the row less half the gap.
      style={[sticker(colors), { width: "48.5%" }]}
      className="h-[68px] flex-row items-center gap-2.5 rounded-card bg-surface px-3 active:opacity-70"
    >
      <View>
        <View
          className="size-11 items-center justify-center rounded-2xl border-2 border-ink"
          style={{ backgroundColor: colors[entry.tint] }}
        >
          <Icon size={22} color={inkOnBright} />
        </View>
        {badge ? (
          <View className="absolute -top-1.5 -right-1.5">
            <CountBadge count={badge} />
          </View>
        ) : null}
      </View>
      <Text
        numberOfLines={2}
        className="min-w-0 flex-1 text-[15px] leading-tight font-black text-ink"
      >
        {label}
      </Text>
    </Pressable>
  );
}
