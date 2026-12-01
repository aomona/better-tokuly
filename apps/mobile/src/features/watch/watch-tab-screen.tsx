import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Tabs } from "#/components/tabs";
import { BrowseLiveScreen } from "#/features/live/browse-screen";
import { ShortsTabScreen } from "#/features/shorts/feed-screen";
import { FeedsScreen } from "#/features/video/feeds-screen";
import { CreateMediaMenu } from "./create-media-menu";

type Section = "videos" | "shorts" | "live";

export function WatchTabScreen() {
  const { t } = useTranslation(["common", "video"]);
  const [section, setSection] = useState<Section>("shorts");

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["top", "left", "right"]}>
      <CreateMediaMenu />
      <View className="flex-row px-4 pt-2 pb-2">
        <Tabs
          testID="watch-section"
          items={[
            { value: "videos", label: t("video:app.hub") },
            { value: "shorts", label: t("common:nav.shorts") },
            { value: "live", label: t("common:nav.live") },
          ]}
          value={section}
          onChange={setSection}
        />
      </View>
      {section === "videos" && <FeedsScreen inWatchTab />}
      {section === "shorts" && <ShortsTabScreen />}
      {section === "live" && <BrowseLiveScreen inWatchTab />}
    </SafeAreaView>
  );
}
