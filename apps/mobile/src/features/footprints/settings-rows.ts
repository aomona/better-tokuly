import { router } from "expo-router";
import { FileUp } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { SettingsRow } from "#/seams/settings";

/** 「インポート」: location history from before Tokuly, into the footprints (#952). */
export default [
  {
    id: "import",
    order: 8,
    icon: FileUp,
    label: () => i18n.t("footprints:settingsRow.title"),
    hint: () => i18n.t("footprints:settingsRow.hint"),
    onPress: () => router.push("/settings/import"),
  },
] satisfies SettingsRow[];
