import { Radio } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** Live streams: friends on air, the channels the viewer follows, everyone public. */
export default [
  {
    id: "live",
    section: "make",
    order: 25,
    href: "/live",
    label: () => i18n.t("live:tiles.watch"),
    icon: Radio,
    tint: "coral",
  },
] satisfies HubEntry[];
