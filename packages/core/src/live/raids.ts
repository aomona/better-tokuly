import { live } from "@tokuly/api";

/** The choices of whose raids a channel takes, in the order offered; `raid.from.<key>` names each. */
export const RAID_POLICIES = [
  { value: live.RaidPolicy.EVERYONE, key: "everyone" },
  { value: live.RaidPolicy.FRIENDS, key: "friends" },
  { value: live.RaidPolicy.NOBODY, key: "nobody" },
] as const;

export type RaidPolicyKey = (typeof RAID_POLICIES)[number]["key"];

/** The key of a policy as stored; a channel that never said takes everyone's. */
export function raidPolicyKey(policy: live.RaidPolicy | undefined): RaidPolicyKey {
  return RAID_POLICIES.find((choice) => choice.value === policy)?.key ?? "everyone";
}
