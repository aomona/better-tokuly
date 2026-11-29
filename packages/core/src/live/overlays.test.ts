import { create } from "@bufbuild/protobuf";
import { live } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { boundedNumber, OVERLAY_KINDS, overlayKindKey, overlaySettings } from "./overlays";

const overlay = (kind: live.OverlayKind, settings?: live.OverlaySettings) =>
  create(live.OverlaySchema, { id: "o", kind, settings });

describe("overlay settings", () => {
  it("start from the defaults of their kind", () => {
    expect(overlaySettings(overlay(live.OverlayKind.CHAT_BOX)).widget.case).toBe("chatBox");
    expect(overlaySettings(overlay(live.OverlayKind.ALERT_BOX)).widget.case).toBe("alertBox");
    expect(overlaySettings(overlay(live.OverlayKind.POLL)).widget.case).toBe("poll");
    const goal = overlaySettings(overlay(live.OverlayKind.GOAL)).widget;
    expect(goal.case === "goal" && [goal.value.kind, goal.value.target]).toEqual([
      live.GoalKind.COINS,
      1000n,
    ]);
  });

  it("keep what is stored", () => {
    const stored = create(live.OverlaySettingsSchema, {
      widget: { case: "goal", value: create(live.GoalSettingsSchema, { target: 5n }) },
    });
    expect(overlaySettings(overlay(live.OverlayKind.GOAL, stored))).toBe(stored);
  });
});

describe("overlay kinds", () => {
  it("name every kind, and read an unknown one as a chat box", () => {
    expect(OVERLAY_KINDS.map((entry) => overlayKindKey(entry.kind))).toEqual([
      "chatBox",
      "alertBox",
      "goal",
      "poll",
    ]);
    expect(overlayKindKey(live.OverlayKind.UNSPECIFIED)).toBe("chatBox");
  });
});

describe("bounded numbers", () => {
  it("stay within their range and read garbage as 0", () => {
    expect(boundedNumber("12", 1, 50)).toBe(12);
    expect(boundedNumber("99", 1, 50)).toBe(50);
    expect(boundedNumber("-3", 0, 600)).toBe(0);
    expect(boundedNumber("abc", 2, 30)).toBe(0);
  });
});
