import { create } from "@bufbuild/protobuf";
import { describe, expect, it } from "vitest";
import * as identity from "./gen/tokuly/identity/v1/identity_pb.js";
import * as notify from "./gen/tokuly/notify/v1/notify_pb.js";
import { clip, maxItems, maxLength, minLength, requestRules, rulesOf } from "./rules.js";

describe("rules from the schema", () => {
  it("reads a field's rules by either name", () => {
    expect(maxLength(notify.RegisterDeviceRequestSchema, "device_name")).toBe(100);
    expect(maxLength(notify.RegisterDeviceRequestSchema, "deviceName")).toBe(100);
    expect(rulesOf(notify.RegisterDeviceRequestSchema, "locale")).toBeUndefined();
    expect(maxLength(notify.PausePushRequestSchema, "durationSeconds")).toBeUndefined();
    expect(minLength(identity.SignUpRequestSchema, "password")).toBe(8);
    expect(maxLength(identity.SignUpRequestSchema, "password")).toBe(256);
    expect(maxItems(notify.DeleteNotificationsRequestSchema, "notificationIds")).toBe(200);
    expect(maxItems(notify.RegisterDeviceRequestSchema, "deviceName")).toBeUndefined();
  });

  it("clips by code points, as the server counts", () => {
    expect(clip("あいう😀え", 4)).toBe("あいう😀");
    expect(clip("short", 100)).toBe("short");
    expect(clip("anything", undefined)).toBe("anything");
  });
});

describe("requestRules", () => {
  it("answers with the reason the server would refuse a request with", async () => {
    const rules = await requestRules();
    const quiet = (startMinute: number, endMinute: number) =>
      create(notify.QuietHoursSchema, { enabled: true, startMinute, endMinute });
    expect(rules.refusal(notify.QuietHoursSchema, quiet(1320, 420))).toBeUndefined();
    // A CEL rule's id is its reason.
    expect(rules.refusal(notify.QuietHoursSchema, quiet(600, 600))).toBe("QUIET_HOURS_INVALID");
    // A field's reason, and a single rule's own one.
    expect(rules.refusal(notify.QuietHoursSchema, quiet(0, 1440))).toBe("QUIET_HOURS_INVALID");
    const ids = (ids: string[]) =>
      create(notify.DeleteNotificationsRequestSchema, { notificationIds: ids });
    expect(rules.refusal(notify.DeleteNotificationsRequestSchema, ids([]))).toBe("IDS_REQUIRED");
    expect(rules.refusal(notify.DeleteNotificationsRequestSchema, ids(["nope"]))).toBe(
      "INVALID_ID",
    );
    // An empty ID breaks `string.uuid` as `string.uuid_empty`.
    expect(rules.refusal(notify.DeleteNotificationsRequestSchema, ids([""]))).toBe("INVALID_ID");
    const many = Array.from({ length: 201 }, () => crypto.randomUUID());
    expect(rules.refusal(notify.DeleteNotificationsRequestSchema, ids(many))).toBe("TOO_MANY_IDS");
    expect(requestRules()).toBe(requestRules());
  });
});
