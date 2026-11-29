import { router } from "expo-router";
import { Server, Users } from "lucide-react-native";
import { SERVER_URL } from "#/lib/config";
import i18n from "#/lib/i18n";
import type { SettingsRow } from "#/seams/settings";

export default [
  {
    id: "accounts",
    order: 10,
    icon: Users,
    label: () => i18n.t("mobile:settings.accounts"),
    onPress: () => router.push("/accounts"),
  },
  {
    id: "server",
    order: 11,
    icon: Server,
    label: () => i18n.t("mobile:settings.serverLabel"),
    hint: () => new URL(SERVER_URL).host,
    onPress: () => router.push("/settings/server"),
  },
] satisfies SettingsRow[];
