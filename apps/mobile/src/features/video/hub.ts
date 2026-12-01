import { Clapperboard } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** Long videos have no tab: the feeds open from the Me tab. */
export default [
  {
    id: "video",
    section: "make",
    order: 30,
    href: "/watch",
    label: () => i18n.t("video:app.hub"),
    icon: Clapperboard,
    tint: "pink",
  },
] satisfies HubEntry[];
