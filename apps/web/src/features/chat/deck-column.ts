import { MessageCircle } from "lucide-react";
import { onDemand } from "#/components/on-demand";
import type { DeckColumnKind } from "#/seams/deck";

/** One conversation, as a deck column. */
export default [
  {
    kind: "chat-conversation",
    order: 50,
    label: "deck:columns.chat-conversation",
    icon: MessageCircle,
    tint: "bg-sky",
    Body: onDemand(
      () => import("./deck-conversation").then((module) => module.ConversationColumn),
      "notice",
    ),
    Picker: onDemand(
      () => import("./deck-conversation").then((module) => module.ConversationPicker),
      "notice",
    ),
  },
] satisfies DeckColumnKind[];
