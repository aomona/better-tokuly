import { live } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { RAID_POLICIES, raidPolicyKey } from "./raids";

describe("raidPolicyKey", () => {
  it("names each policy the server knows", () => {
    expect(RAID_POLICIES.map((choice) => raidPolicyKey(choice.value))).toEqual([
      "everyone",
      "friends",
      "nobody",
    ]);
  });

  it("takes everyone's raids when the channel never said", () => {
    expect(raidPolicyKey(live.RaidPolicy.UNSPECIFIED)).toBe("everyone");
    expect(raidPolicyKey(undefined)).toBe("everyone");
  });
});
