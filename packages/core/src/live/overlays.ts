import { create } from "@bufbuild/protobuf";
import { live } from "@tokuly/api";

/**
 * The OBS widgets of a channel (`OverlayService`): which kinds there are and
 * what a widget starts from. Each app draws its own configurator.
 */

const { OverlayKind, GoalKind } = live;

/** The kinds of widget in the order they are offered; `key` names their strings (`live:overlays.kinds.<key>`). */
export const OVERLAY_KINDS = [
  { kind: OverlayKind.CHAT_BOX, key: "chatBox" },
  { kind: OverlayKind.ALERT_BOX, key: "alertBox" },
  { kind: OverlayKind.GOAL, key: "goal" },
  { kind: OverlayKind.POLL, key: "poll" },
] as const;

export type OverlayKindKey = (typeof OVERLAY_KINDS)[number]["key"];

/** The strings key of a kind (an unknown kind reads as a chat box). */
export function overlayKindKey(kind: live.OverlayKind): OverlayKindKey {
  return (OVERLAY_KINDS.find((entry) => entry.kind === kind) ?? OVERLAY_KINDS[0]).key;
}

/** Widgets one channel may have (the server's `MAX_OVERLAYS`). */
export const OVERLAY_LIMIT = 20;

/** The settings a widget is edited from: its own, or the defaults of its kind when it has none stored. */
export function overlaySettings(overlay: live.Overlay): live.OverlaySettings {
  if (overlay.settings?.widget.case) return overlay.settings;
  const widget =
    overlay.kind === OverlayKind.ALERT_BOX
      ? ({ case: "alertBox", value: create(live.AlertBoxSettingsSchema, {}) } as const)
      : overlay.kind === OverlayKind.GOAL
        ? ({
            case: "goal",
            value: create(live.GoalSettingsSchema, { kind: GoalKind.COINS, target: 1000n }),
          } as const)
        : overlay.kind === OverlayKind.POLL
          ? ({ case: "poll", value: create(live.PollWidgetSettingsSchema, {}) } as const)
          : ({ case: "chatBox", value: create(live.ChatBoxSettingsSchema, {}) } as const);
  return create(live.OverlaySettingsSchema, { widget });
}

/** A number typed into a settings field, kept within `min`..`max` (0 when it is no number). */
export function boundedNumber(text: string, min: number, max: number): number {
  const value = Number.parseInt(text, 10);
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : 0;
}
