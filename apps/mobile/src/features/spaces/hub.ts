import { Mic } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** Rooms and hangouts: who is talking now, what is coming, the viewer's hangouts. */
export default [
  {
    id: "spaces",
    section: "play",
    order: 45,
    href: "/spaces",
    label: () => i18n.t("spaces:title"),
    icon: Mic,
    tint: "sky",
    badge: "spaces",
  },
] satisfies HubEntry[];
