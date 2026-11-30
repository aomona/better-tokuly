import { FlashList } from "@shopify/flash-list";
import { useQueryClient } from "@tanstack/react-query";
import type { common, notify } from "@tokuly/api";
import { VolumeX } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { Spinner } from "#/components/page";
import { errorMessage } from "#/lib/errors";
import { usePullRefresh } from "#/lib/pull-refresh";
import { useTheme } from "#/lib/theme";
import { unmuteUser, useMutedUsers } from "./preferences";

/** People whose notifications never arrive, each with a way back. */
export function MutedUsersScreen() {
  const { t } = useTranslation("notifications");
  const { colors } = useTheme();
  const query = useMutedUsers();
  const refresh = usePullRefresh(() => query.refetch());
  const users = query.data?.pages.flatMap((page) => page.users) ?? [];

  return (
    <View className="flex-1 bg-bg" testID="muted-users-screen">
      <Text className="px-4 pt-3 pb-1 text-sm text-ink-soft">{t("muted.lead")}</Text>
      {query.isPending ? (
        <Spinner />
      ) : (
        <FlashList
          data={users}
          keyExtractor={(entry) => entry.user?.id ?? ""}
          renderItem={({ item }) => <MutedUserRow entry={item} />}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
          }}
          onRefresh={refresh.onRefresh}
          refreshing={refresh.refreshing}
          ListEmptyComponent={
            <View className="flex-row items-center gap-2 px-4 py-5">
              <VolumeX size={16} color={colors["ink-faint"]} />
              <Text className="text-sm text-ink-faint">{t("muted.empty")}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

function MutedUserRow({ entry }: { entry: notify.MutedUser }) {
  const { t } = useTranslation("notifications");
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const user = entry.user;
  if (!user) return null;

  const unmute = () => {
    setBusy(true);
    unmuteUser(queryClient, user.id)
      .then((done) => done && Alert.alert(t("muted.toast.unmuted", { name: user.displayName })))
      .catch((error) => Alert.alert(errorMessage(error, { namespace: "notifications" })))
      .finally(() => setBusy(false));
  };

  return <MutedUserRowBody user={user} busy={busy} onUnmute={unmute} />;
}

function MutedUserRowBody({
  user,
  busy,
  onUnmute,
}: {
  user: common.UserSummary;
  busy: boolean;
  onUnmute(): void;
}) {
  const { t } = useTranslation("notifications");
  return (
    <View
      testID={`muted-user-${user.handle}`}
      className="flex-row items-center gap-3 border-b border-line bg-surface px-4 py-3"
    >
      <Avatar user={user} size="md" />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="font-black text-ink">
          {user.displayName}
        </Text>
        <Text numberOfLines={1} className="text-sm font-bold text-ink-soft">
          @{user.handle}
        </Text>
      </View>
      <Button
        testID={`unmute-${user.handle}`}
        size="sm"
        variant="secondary"
        loading={busy}
        accessibilityLabel={t("muted.unmuteOf", { name: user.displayName })}
        onPress={onUnmute}
      >
        {t("muted.unmute")}
      </Button>
    </View>
  );
}
