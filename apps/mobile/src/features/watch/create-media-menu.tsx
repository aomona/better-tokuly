import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ActionSheet } from "#/components/action-sheet";
import { Button } from "#/components/button";
import { useTheme } from "#/lib/theme";

export function CreateMediaMenu() {
  const { t } = useTranslation(["common", "video", "shorts", "live"]);
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View className="items-end px-4 pt-2">
      <Button
        testID="media-create"
        size="sm"
        icon={<Plus size={16} color={colors["on-brand"]} />}
        onPress={() => setOpen(true)}
      >
        {t("common:actions.createMedia")}
      </Button>
      <ActionSheet
        visible={open}
        title={t("common:actions.createMedia")}
        onClose={() => setOpen(false)}
        actions={[
          {
            key: "create-video",
            label: t("video:studio.upload.action"),
            onPress: () => router.push("/studio/upload"),
          },
          {
            key: "create-short",
            label: t("shorts:bar.post"),
            onPress: () => router.push("/shorts/new"),
          },
          {
            key: "create-live",
            label: t("live:browse.goLive"),
            onPress: () => router.push("/live/studio/new"),
          },
        ]}
      />
    </View>
  );
}
