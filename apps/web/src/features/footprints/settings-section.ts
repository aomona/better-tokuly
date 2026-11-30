import { FileUp } from "lucide-react";
import type { SettingsSection } from "#/seams/settings";

/** 「インポート」: location history from before Tokuly, into the footprints (#952). */
export default {
  id: "import",
  order: 85,
  to: "/settings/import",
  icon: FileUp,
  tint: "bg-lime text-[#17122b]",
  title: "footprints:settingsRow.title",
  hint: "footprints:settingsRow.hint",
} satisfies SettingsSection;
