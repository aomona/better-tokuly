import { Globe } from "lucide-react";
import type { SettingsSection } from "#/seams/settings";

/** The row of `/settings` that leads to federation: the account on other servers. */
export default {
  id: "federation",
  order: 44,
  to: "/settings/federation",
  icon: Globe,
  tint: "bg-sky text-[#17122b]",
  title: "federation:settingsRow.title",
  hint: "federation:settingsRow.hint",
} satisfies SettingsSection;
