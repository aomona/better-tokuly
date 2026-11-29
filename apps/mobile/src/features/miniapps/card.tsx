import type { chat } from "@tokuly/api";
import { tokenize } from "@tokuly/core/chat";
import { type MiniAppLink, readMiniAppLink } from "@tokuly/core/miniapps";
import { router } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { WEB_URL } from "#/lib/config";
import { useTheme } from "#/lib/theme";
import { useMiniApp } from "./api";
import { AppIcon } from "./parts";

/** The mini app a link in a message opens, if it is a link to one on this server. */
export function miniAppLinkOf(href: string): MiniAppLink | undefined {
  return readMiniAppLink(href, WEB_URL);
}

/** Opens a mini app; with the conversation it was opened from, it can share a card back. */
export function openMiniApp(link: MiniAppLink, conversationId?: string): void {
  router.push({
    pathname: "/miniapps/[id]",
    params: {
      id: link.appId,
      ...(link.path ? { p: link.path } : {}),
      ...(conversationId ? { c: conversationId } : {}),
    },
  });
}

/**
 * The card under a message that links to a mini app: its icon and name and
 * a button that opens it with this conversation. Nothing while it loads, or
 * when it cannot be opened (not approved, taken down): the link stays.
 */
export function MessageMiniAppCard({ message, mine }: { message: chat.Message; mine: boolean }) {
  const link = tokenize(message.text, [], false)
    .flatMap((token) => (token.type === "link" ? [token.href] : []))
    .map(miniAppLinkOf)
    .find((found) => found !== undefined);
  if (!link) return null;
  return <MiniAppCard link={link} conversationId={message.conversationId} mine={mine} />;
}

function MiniAppCard({
  link,
  conversationId,
  mine,
}: {
  link: MiniAppLink;
  conversationId: string;
  mine: boolean;
}) {
  const { t } = useTranslation("mobile");
  const { colors } = useTheme();
  const miniApp = useMiniApp(link.appId).data?.miniApp;
  if (!miniApp) return null;
  return (
    <Pressable
      testID="mini-app-card"
      accessibilityRole="button"
      accessibilityLabel={`${miniApp.name} ${t("miniApps.card.open")}`}
      onPress={() => openMiniApp(link, conversationId)}
      className={`mt-1 w-64 flex-row items-center gap-3 rounded-2xl border-2 p-2.5 ${
        mine ? "border-on-brand/30 bg-on-brand/10" : "border-line bg-bg"
      }`}
    >
      <AppIcon icon={miniApp.icon} name={miniApp.name} />
      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-1">
          <Sparkles size={12} color={mine ? colors["on-brand"] : colors["ink-faint"]} />
          <Text className={`text-[11px] font-bold ${mine ? "text-on-brand" : "text-ink-faint"}`}>
            {t("miniApps.card.label")}
          </Text>
        </View>
        <Text numberOfLines={1} className={`font-black ${mine ? "text-on-brand" : "text-ink"}`}>
          {miniApp.name}
        </Text>
      </View>
      <View className={`rounded-full px-3 py-1 ${mine ? "bg-on-brand" : "bg-brand"}`}>
        <Text className={`text-sm font-black ${mine ? "text-brand-strong" : "text-on-brand"}`}>
          {t("miniApps.card.open")}
        </Text>
      </View>
    </Pressable>
  );
}
