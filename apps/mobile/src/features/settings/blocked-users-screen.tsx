import { FlashList } from "@shopify/flash-list";
import { useQueryClient } from "@tanstack/react-query";
import type { common } from "@tokuly/api";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { errorMessage } from "#/lib/errors";
import { usePullRefresh } from "#/lib/pull-refresh";
import { unblockUser, useBlockedUsers } from "./data";

/** The people you blocked, most recent first, each with "unblock". */
export function BlockedUsersScreen() {
  const { t } = useTranslation("settings");
  const query = useBlockedUsers();
  const refresh = usePullRefresh(() => query.refetch());
  const users = query.data?.pages.flatMap((page) => page.users) ?? [];

  return (
    <View className="flex-1 bg-bg" testID="blocked-users-screen">
      <Text className="px-4 pt-3 pb-1 text-sm text-ink-soft">{t("privacy.blocked.lead")}</Text>
      {query.isPending ? (
        <Spinner />
      ) : (
        <FlashList
          data={users}
          keyExtractor={(user) => user.id}
          renderItem={({ item }) => <BlockedUserRow user={item} />}
          onEndReached={() => {
            if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
          }}
          onRefresh={refresh.onRefresh}
          refreshing={refresh.refreshing}
          ListEmptyComponent={
            <EmptyState
              emoji="🕊️"
              title={t("privacy.blocked.empty")}
              body={t("privacy.blocked.emptyBody")}
            />
          }
        />
      )}
    </View>
  );
}

function BlockedUserRow({ user }: { user: common.UserSummary }) {
  const { t } = useTranslation("settings");
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const unblock = () => {
    Alert.alert(
      t("privacy.blocked.unblockTitle", { name: user.displayName }),
      t("privacy.blocked.unblockBody"),
      [
        { text: t("actions.cancel"), style: "cancel" },
        {
          text: t("privacy.blocked.unblock"),
          onPress: () => {
            setBusy(true);
            unblockUser(queryClient, user.id)
              .catch((error) => Alert.alert(errorMessage(error, { namespace: "settings" })))
              .finally(() => setBusy(false));
          },
        },
      ],
    );
  };

  return (
    <View
      testID={`blocked-user-${user.handle}`}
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
        testID={`unblock-${user.handle}`}
        size="sm"
        variant="secondary"
        loading={busy}
        onPress={unblock}
      >
        {t("privacy.blocked.unblock")}
      </Button>
    </View>
  );
}
