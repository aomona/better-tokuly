import { router } from "expo-router";
import { Globe } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { SettingsRow } from "#/seams/settings";

export default [
  {
    id: "federation",
    order: 5,
    icon: Globe,
    label: () => i18n.t("federation:settingsRow.title"),
    hint: () => i18n.t("federation:settingsRow.hint"),
    onPress: () => router.push("/settings/federation"),
  },
] satisfies SettingsRow[];
