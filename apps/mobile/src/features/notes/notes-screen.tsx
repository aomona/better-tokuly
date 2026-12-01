import type { TimelineSource } from "@tokuly/core/notes";
import { router } from "expo-router";
import { ListFilter, PenLine } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ActionSheet, type SheetAction } from "#/components/action-sheet";
import { IconButton } from "#/components/icon-button";
import { Tabs } from "#/components/tabs";
import { webScreenHref } from "#/features/web/handoff";
import { useTheme } from "#/lib/theme";
import { composeHref } from "./compose-href";
import { useAntennas, useReadableLists } from "./data";
import { Timeline } from "./timeline";

const TABS = ["home", "following", "global", "mentions"] as const;
type Tab = (typeof TABS)[number];

/** What the tab shows: one of the fixed timelines, or a list or an antenna picked from the sheet. */
type Shown =
  | { kind: Tab }
  | { kind: "list"; listId: string; name: string }
  | { kind: "antenna"; antennaId: string; name: string };

const sourceOf = (shown: Shown): TimelineSource =>
  shown.kind === "list"
    ? { kind: "list", listId: shown.listId }
    : shown.kind === "antenna"
      ? { kind: "antenna", antennaId: shown.antennaId }
      : { kind: shown.kind };

const sourceId = (shown: Shown) =>
  shown.kind === "list"
    ? `list:${shown.listId}`
    : shown.kind === "antenna"
      ? `antenna:${shown.antennaId}`
      : shown.kind;

/**
 * The notes tab: friends' notes (home), the people followed, everyone, and
 * mentions, plus the viewer's lists and antennas to read. Writing is the
 * pen; drafts, clips, channels and what stays on the web (mutes, editing
 * lists and antennas) are in the sheet.
 */
export function NotesScreen() {
  const { t } = useTranslation("notes");
  const { t: tm } = useTranslation("mobile");
  const { colors } = useTheme();
  const [shown, setShown] = useState<Shown>({ kind: "home" });
  const [picking, setPicking] = useState(false);
  const lists = useReadableLists();
  const antennas = useAntennas();

  const readable: SheetAction[] = [
    ...[
      ...(lists.mine.data ?? []),
      ...(lists.followed.data?.pages.flatMap((page) => page.lists) ?? []),
    ].map(
      (list): SheetAction => ({
        key: `list-${list.id}`,
        label: `📋 ${list.name}`,
        onPress: () => setShown({ kind: "list", listId: list.id, name: list.name }),
      }),
    ),
    ...(antennas.data ?? []).map(
      (antenna): SheetAction => ({
        key: `antenna-${antenna.id}`,
        label: `📡 ${antenna.name}`,
        onPress: () => setShown({ kind: "antenna", antennaId: antenna.id, name: antenna.name }),
      }),
    ),
  ];
  const more: SheetAction[] = [
    { key: "drafts", label: t("drafts.title"), onPress: () => router.push("/notes/drafts") },
    { key: "clips", label: tm("notes.clips"), onPress: () => router.push("/notes/clips") },
    {
      key: "channels",
      label: t("channels:title"),
      onPress: () => router.push("/notes/channels"),
    },
    {
      key: "lists",
      label: t("notelists:tile"),
      onPress: () => router.push("/notes/lists"),
    },
    {
      key: "mutes",
      label: t("mutes.title"),
      onPress: () => router.push(webScreenHref("/settings/notes") as never),
    },
  ];

  const picked = shown.kind === "list" || shown.kind === "antenna" ? shown : null;
  const empty =
    shown.kind === "list"
      ? {
          emoji: "📋",
          title: t("notelists:list.emptyTimeline"),
          body: t("notelists:list.emptyTimelineBody"),
        }
      : shown.kind === "antenna"
        ? {
            emoji: "📡",
            title: t("notelists:antennas.emptyTimeline"),
            body: t("notelists:antennas.emptyTimelineBody"),
          }
        : {
            emoji: shown.kind === "mentions" ? "📮" : "📝",
            title: t(`empty.${shown.kind}`),
            body: t(`empty.${shown.kind}Body`),
          };
  return (
    <View className="flex-1 bg-bg" testID="notes-screen">
      <View className="flex-row items-center justify-between gap-2 px-4 pt-3 pb-2">
        <Tabs
          testID="notes-tab"
          items={[
            ...TABS.map((tab) => ({ value: tab as string, label: t(`tabs.${tab}`) })),
            ...(picked
              ? [
                  {
                    value: sourceId(picked),
                    label: `${picked.kind === "list" ? "📋" : "📡"} ${picked.name}`,
                  },
                ]
              : []),
          ]}
          value={sourceId(shown)}
          onChange={(value) => {
            const tab = TABS.find((key) => key === value);
            if (tab) setShown({ kind: tab });
          }}
        />
        <IconButton
          testID="notes-sources"
          label={tm("notes.sources")}
          icon={<ListFilter color={colors.ink} size={20} />}
          onPress={() => setPicking(true)}
        />
      </View>
      <Timeline
        key={sourceId(shown)}
        source={sourceOf(shown)}
        empty={empty}
        testID="notes-timeline"
      />
      <View className="absolute right-5 bottom-5">
        <IconButton
          testID="notes-compose"
          look="primary"
          label={t("compose.open")}
          icon={<PenLine color={colors["on-brand"]} size={24} />}
          onPress={() => router.push(composeHref())}
        />
      </View>
      <ActionSheet
        visible={picking}
        title={readable.length > 0 ? tm("notes.sources") : tm("notes.noSources")}
        actions={[...readable, ...more]}
        onClose={() => setPicking(false)}
      />
    </View>
  );
}
