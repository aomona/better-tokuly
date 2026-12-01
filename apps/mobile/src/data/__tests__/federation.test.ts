import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import { SubjectType } from "../../../../../packages/api/src/gen/tokuly/common/v1/common_pb.ts";
import {
  CreateReportRequestSchema,
  CreateReportResponseSchema,
  ReportCategory,
} from "../../../../../packages/api/src/gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  BlockRemoteAccountRequestSchema,
  BlockRemoteAccountResponseSchema,
  FederationUnavailableReason,
  FollowRemoteAccountRequestSchema,
  FollowRemoteAccountResponseSchema,
  GetFederationSettingsResponseSchema,
  HideRemoteServerRequestSchema,
  HideRemoteServerResponseSchema,
  InstancePolicy,
  ListHiddenRemoteServersResponseSchema,
  ListInstanceActionsResponseSchema,
  ListInstancesRequestSchema,
  ListInstancesResponseSchema,
  ListRemoteFollowersResponseSchema,
  ListRemoteFollowingResponseSchema,
  LookUpRemoteAccountRequestSchema,
  LookUpRemoteAccountResponseSchema,
  RemoteFollowState,
  RemoveRemoteFollowerRequestSchema,
  RemoveRemoteFollowerResponseSchema,
  RotateFederationKeyResponseSchema,
  SetInstancePolicyRequestSchema,
  SetInstancePolicyResponseSchema,
  UnblockRemoteAccountRequestSchema,
  UnblockRemoteAccountResponseSchema,
  UnfollowRemoteAccountRequestSchema,
  UnfollowRemoteAccountResponseSchema,
  UnhideRemoteServerRequestSchema,
  UnhideRemoteServerResponseSchema,
  UpdateFederationSettingsRequestSchema,
  UpdateFederationSettingsResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/federation/v1/federation_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import {
  federationHandlers,
  getFederationRuntimeSnapshotForTests,
} from "../features/federation.ts";
import { runForget } from "../lifecycle.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { readVault, upsertAccountInVault, writeVault } from "../vault.ts";

function createMemoryStore(initial: Record<string, string> = {}): Store {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
    },
    forget: (k) => {
      map.delete(k);
    },
    has: (k) => map.has(k),
    locked: () => false,
    unlock: async (k) => map.get(k) ?? null,
    protect: async () => {},
    unprotect: async () => {},
    keepKey: async () => {},
    key: async () => null,
  };
}

function createAuthedStore(
  serverUrl: string,
  accountId = "u_me",
  handle = "me",
  token = "tok_test",
): Store {
  const store = createMemoryStore();
  let vault = readVault(store);
  vault = upsertAccountInVault(
    vault,
    serverUrl,
    {
      accountId,
      handle,
      displayName: "Me",
      avatarUrl: "",
      token,
      refreshToken: "ref_test",
      sessionId: "sess_1",
      updatedAt: 1000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
}

function assertJsonSafeFlatValue(value: unknown, path = "root"): void {
  expect(typeof value).not.toBe("bigint");
  expect(value).not.toBeUndefined();
  if (Array.isArray(value)) {
    for (let idx = 0; idx < value.length; idx += 1) {
      assertJsonSafeFlatValue(value[idx], `${path}[${idx}]`);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertJsonSafeFlatValue(v, `${path}.${k}`);
    }
  }
}

describe("federation data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports the complete set of uniquely prefixed federationHandlers", () => {
    expect(Object.keys(federationHandlers).sort()).toEqual([
      "federationFollowRemote",
      "federationHideDomain",
      "federationLoadDomains",
      "federationLoadHome",
      "federationLoadRelays",
      "federationLookupAccount",
      "federationRemoveFollower",
      "federationReportRemoteAccount",
      "federationRotateKey",
      "federationSetDomainRule",
      "federationSetRemoteBlock",
      "federationSetRemoteMute",
      "federationSubscribeRelay",
      "federationTestRelay",
      "federationToggleEnabled",
      "federationUnfollowRemote",
      "federationUnsubscribeRelay",
    ]);
  });

  it("loads overview, resolves remote accounts, executes peer/relay/domain operations via Connect protobuf", async () => {
    const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
    let federationEnabled = true;
    let keySeconds = 1700000000n;
    const hiddenHosts = new Set<string>(["muted.example"]);
    let adminForbidden = false;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());
        const ts = create(TimestampSchema, { seconds: keySeconds, nanos: 0 });

        if (url.pathname === "/tokuly.federation.v1.FederationService/GetFederationSettings") {
          const bytes = toBinary(
            GetFederationSettingsResponseSchema,
            create(GetFederationSettingsResponseSchema, {
              settings: {
                enabled: federationEnabled,
                unavailableReason: FederationUnavailableReason.UNSPECIFIED,
                address: "@me@tokuly.example",
                actorUrl: federationEnabled ? "https://tokuly.example/ap/users/me" : "",
                keyCreatedAt: federationEnabled ? ts : undefined,
                remoteFollowerCount: 5,
                remoteFollowingCount: 2,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/UpdateFederationSettings") {
          const decoded = fromBinary(UpdateFederationSettingsRequestSchema, raw);
          federationEnabled = decoded.enabled;
          calls.push({ path: url.pathname, body: { enabled: decoded.enabled } });
          const bytes = toBinary(
            UpdateFederationSettingsResponseSchema,
            create(UpdateFederationSettingsResponseSchema, {
              settings: {
                enabled: federationEnabled,
                unavailableReason: FederationUnavailableReason.UNSPECIFIED,
                address: "@me@tokuly.example",
                actorUrl: federationEnabled ? "https://tokuly.example/ap/users/me" : "",
                keyCreatedAt: federationEnabled ? ts : undefined,
                remoteFollowerCount: 5,
                remoteFollowingCount: 2,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/RotateFederationKey") {
          keySeconds = 1700086400n;
          const bytes = toBinary(
            RotateFederationKeyResponseSchema,
            create(RotateFederationKeyResponseSchema, {
              settings: {
                enabled: federationEnabled,
                unavailableReason: FederationUnavailableReason.UNSPECIFIED,
                address: "@me@tokuly.example",
                actorUrl: "https://tokuly.example/ap/users/me",
                keyCreatedAt: create(TimestampSchema, { seconds: keySeconds, nanos: 0 }),
                remoteFollowerCount: 5,
                remoteFollowingCount: 2,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/ListRemoteFollowing") {
          const bytes = toBinary(
            ListRemoteFollowingResponseSchema,
            create(ListRemoteFollowingResponseSchema, {
              accounts: [
                {
                  id: "ra_alice",
                  actorUrl: "https://mastodon.social/users/alice",
                  address: "@alice@mastodon.social",
                  displayName: "Alice",
                  summary: "Fediverse traveler",
                  profileUrl: "https://mastodon.social/@alice",
                  bot: false,
                  followState: RemoteFollowState.FOLLOWING,
                  blocked: false,
                  serverHidden: false,
                  avatar: { url: "https://tokuly.example/proxy/alice.png" },
                  fields: [{ name: "Web", value: "https://alice.example" }],
                },
                {
                  id: "ra_relaybot",
                  actorUrl: "https://relay.fedibird.example/actor",
                  address: "@relay@relay.fedibird.example",
                  displayName: "Fedibird Relay",
                  summary: "Public relay actor",
                  profileUrl: "https://relay.fedibird.example",
                  bot: true,
                  followState: RemoteFollowState.FOLLOWING,
                  blocked: false,
                  serverHidden: false,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/ListRemoteFollowers") {
          const bytes = toBinary(
            ListRemoteFollowersResponseSchema,
            create(ListRemoteFollowersResponseSchema, {
              followers: [
                {
                  id: "rf_bob",
                  actorUrl: "https://misskey.io/users/bob",
                  address: "@bob@misskey.io",
                  displayName: "Bob",
                  profileUrl: "https://misskey.io/@bob",
                  followedAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/ListHiddenRemoteServers") {
          const bytes = toBinary(
            ListHiddenRemoteServersResponseSchema,
            create(ListHiddenRemoteServersResponseSchema, {
              hosts: [...hiddenHosts],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/LookUpRemoteAccount") {
          const decoded = fromBinary(LookUpRemoteAccountRequestSchema, raw);
          calls.push({ path: url.pathname, body: { address: decoded.address } });
          if (decoded.address === "@relay@relay.example") {
            const bytes = toBinary(
              LookUpRemoteAccountResponseSchema,
              create(LookUpRemoteAccountResponseSchema, {
                account: {
                  id: "ra_relay_new",
                  actorUrl: "https://relay.example/actor",
                  address: "@relay@relay.example",
                  displayName: "Relay Example",
                  bot: true,
                  followState: RemoteFollowState.UNSPECIFIED,
                },
              }),
            );
            return new Response(bytes.slice(), {
              status: 200,
              headers: { "content-type": "application/proto" },
            });
          }
          const bytes = toBinary(
            LookUpRemoteAccountResponseSchema,
            create(LookUpRemoteAccountResponseSchema, {
              account: {
                id: "ra_carol",
                actorUrl: "https://misskey.example/users/carol",
                address: "@carol@misskey.example",
                displayName: "Carol",
                summary: "Hello fediverse!",
                profileUrl: "https://misskey.example/@carol",
                bot: false,
                followState: RemoteFollowState.UNSPECIFIED,
                blocked: false,
                serverHidden: false,
                fields: [{ name: "Home", value: "Tokyo" }],
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/FollowRemoteAccount") {
          const decoded = fromBinary(FollowRemoteAccountRequestSchema, raw);
          calls.push({ path: url.pathname, body: { actorUrl: decoded.actorUrl } });
          const bytes = toBinary(
            FollowRemoteAccountResponseSchema,
            create(FollowRemoteAccountResponseSchema, {
              account: {
                id: "ra_carol",
                actorUrl: decoded.actorUrl,
                address: "@carol@misskey.example",
                displayName: "Carol",
                followState: RemoteFollowState.PENDING,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/UnfollowRemoteAccount") {
          const decoded = fromBinary(UnfollowRemoteAccountRequestSchema, raw);
          calls.push({ path: url.pathname, body: { actorUrl: decoded.actorUrl } });
          const bytes = toBinary(
            UnfollowRemoteAccountResponseSchema,
            create(UnfollowRemoteAccountResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/BlockRemoteAccount") {
          const decoded = fromBinary(BlockRemoteAccountRequestSchema, raw);
          calls.push({ path: url.pathname, body: { actorUrl: decoded.actorUrl } });
          const bytes = toBinary(
            BlockRemoteAccountResponseSchema,
            create(BlockRemoteAccountResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/UnblockRemoteAccount") {
          const decoded = fromBinary(UnblockRemoteAccountRequestSchema, raw);
          calls.push({ path: url.pathname, body: { actorUrl: decoded.actorUrl } });
          const bytes = toBinary(
            UnblockRemoteAccountResponseSchema,
            create(UnblockRemoteAccountResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/RemoveRemoteFollower") {
          const decoded = fromBinary(RemoveRemoteFollowerRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { followerId: decoded.followerId, block: decoded.block },
          });
          const bytes = toBinary(
            RemoveRemoteFollowerResponseSchema,
            create(RemoveRemoteFollowerResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.engagement.v1.ReportService/CreateReport") {
          const decoded = fromBinary(CreateReportRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: {
              subjectType: decoded.subject?.type,
              subjectId: decoded.subject?.id,
              category: decoded.category,
              forwardToRemote: decoded.forwardToRemote,
            },
          });
          const bytes = toBinary(
            CreateReportResponseSchema,
            create(CreateReportResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/HideRemoteServer") {
          const decoded = fromBinary(HideRemoteServerRequestSchema, raw);
          hiddenHosts.add(decoded.host);
          calls.push({ path: url.pathname, body: { host: decoded.host } });
          const bytes = toBinary(
            HideRemoteServerResponseSchema,
            create(HideRemoteServerResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationService/UnhideRemoteServer") {
          const decoded = fromBinary(UnhideRemoteServerRequestSchema, raw);
          hiddenHosts.delete(decoded.host);
          calls.push({ path: url.pathname, body: { host: decoded.host } });
          const bytes = toBinary(
            UnhideRemoteServerResponseSchema,
            create(UnhideRemoteServerResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationAdminService/ListInstances") {
          if (adminForbidden) {
            return new Response(
              JSON.stringify({ code: "permission_denied", message: "FORBIDDEN" }),
              {
                status: 403,
                headers: { "content-type": "application/json", "x-tokuly-error": "FORBIDDEN" },
              },
            );
          }
          const decoded = fromBinary(ListInstancesRequestSchema, raw);
          calls.push({ path: url.pathname, body: { policy: decoded.policy ?? 0 } });
          const allInstances = [
            {
              host: "mastodon.social",
              policy: InstancePolicy.UNSPECIFIED,
              reason: "",
              lastSeenAt: ts,
              accountCount: 120n,
              followerCount: 15n,
              followingCount: 9n,
              interactionCount: 440n,
            },
            {
              host: "spam.example",
              policy: InstancePolicy.SUSPEND,
              reason: "Automated spam",
              lastSeenAt: ts,
              accountCount: 3n,
              followerCount: 0n,
              followingCount: 0n,
              interactionCount: 12n,
            },
            {
              host: "noisy.example",
              policy: InstancePolicy.SILENCE,
              reason: "Too noisy",
              lastSeenAt: ts,
              accountCount: 8n,
              followerCount: 2n,
              followingCount: 1n,
              interactionCount: 33n,
            },
          ];
          const instances =
            decoded.policy !== undefined
              ? allInstances.filter((i) => i.policy === decoded.policy)
              : allInstances;
          const bytes = toBinary(
            ListInstancesResponseSchema,
            create(ListInstancesResponseSchema, { instances }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationAdminService/ListInstanceActions") {
          const bytes = toBinary(
            ListInstanceActionsResponseSchema,
            create(ListInstanceActionsResponseSchema, {
              actions: [
                {
                  id: "act_1",
                  host: "spam.example",
                  policyBefore: InstancePolicy.UNSPECIFIED,
                  policyAfter: InstancePolicy.SUSPEND,
                  reason: "Automated spam",
                  staff: { id: "u_mod", handle: "mod", displayName: "Mod" },
                  createdAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.federation.v1.FederationAdminService/SetInstancePolicy") {
          const decoded = fromBinary(SetInstancePolicyRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { host: decoded.host, policy: decoded.policy, reason: decoded.reason },
          });
          const bytes = toBinary(
            SetInstancePolicyResponseSchema,
            create(SetInstancePolicyResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        return new Response("not found", { status: 404 });
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      // 1. Load home overview
      const home = await federationHandlers.federationLoadHome([1, false], store);
      assertJsonSafeFlatValue(home);
      expect(home.error).toBe("");
      expect(home.enabled).toBe(true);
      expect(home.address).toBe("@me@tokuly.example");
      expect(home.deliveryStatus).toBe("active");
      expect(home.following).toHaveLength(2);
      expect(home.following[0]).toMatchObject({
        address: "@alice@mastodon.social",
        host: "mastodon.social",
        followState: "following",
        fieldsSummary: "Web: https://alice.example",
      });
      expect(home.followers).toHaveLength(1);
      expect(home.followers[0]?.address).toBe("@bob@misskey.io");
      expect(home.hiddenHosts).toEqual(["muted.example"]);

      // 2. Lookup + Follow + Mute + Block + Report
      const lookupRes = await federationHandlers.federationLookupAccount(
        ["carol@misskey.example", false],
        store,
      );
      assertJsonSafeFlatValue(lookupRes);
      expect(lookupRes.ok).toBe(true);
      expect(lookupRes.found).toBe(true);
      expect(lookupRes.account.address).toBe("@carol@misskey.example");
      expect(calls.at(-1)?.body).toEqual({ address: "@carol@misskey.example" });

      const followRes = await federationHandlers.federationFollowRemote(
        ["https://misskey.example/users/carol", false],
        store,
      );
      assertJsonSafeFlatValue(followRes);
      expect(followRes.ok).toBe(true);
      expect(followRes.followState).toBe("pending");

      const muteRes = await federationHandlers.federationSetRemoteMute(
        ["https://misskey.example/users/carol", true],
        store,
      );
      expect(muteRes.ok).toBe(true);
      expect(muteRes.muted).toBe(true);

      const blockRes = await federationHandlers.federationSetRemoteBlock(
        ["https://misskey.example/users/carol", true],
        store,
      );
      expect(blockRes.ok).toBe(true);
      expect(blockRes.blocked).toBe(true);

      const unblockRes = await federationHandlers.federationSetRemoteBlock(
        ["https://misskey.example/users/carol", false],
        store,
      );
      expect(unblockRes.ok).toBe(true);
      expect(unblockRes.blocked).toBe(false);

      const unfollowRes = await federationHandlers.federationUnfollowRemote(
        ["https://misskey.example/users/carol"],
        store,
      );
      expect(unfollowRes.ok).toBe(true);

      const removeFolRes = await federationHandlers.federationRemoveFollower(
        ["rf_bob", true],
        store,
      );
      expect(removeFolRes).toEqual({ ok: true, error: "" });
      expect(calls.at(-1)?.body).toEqual({ followerId: "rf_bob", block: true });

      const reportRes = await federationHandlers.federationReportRemoteAccount(
        ["ra_carol", "harassment", "abuse report", true],
        store,
      );
      expect(reportRes).toEqual({ ok: true, error: "" });
      expect(calls.at(-1)?.body).toEqual({
        subjectType: SubjectType.REMOTE_ACCOUNT,
        subjectId: "ra_carol",
        category: ReportCategory.HARASSMENT,
        forwardToRemote: true,
      });

      // 3. Key rotation & toggle off/on
      const rotateRes = await federationHandlers.federationRotateKey([false], store);
      expect(rotateRes.ok).toBe(true);
      expect(rotateRes.keyCreatedAtLabel.length).toBeGreaterThan(0);

      const toggleOff = await federationHandlers.federationToggleEnabled([false, false], store);
      expect(toggleOff.ok).toBe(true);
      expect(toggleOff.enabled).toBe(false);

      const toggleOn = await federationHandlers.federationToggleEnabled([true, false], store);
      expect(toggleOn.ok).toBe(true);
      expect(toggleOn.enabled).toBe(true);

      // 4. Relays: subscribe URL, subscribe @relay@host, reject suspended host, test, unsubscribe
      const subUrlRes = await federationHandlers.federationSubscribeRelay(
        ["https://relay.ja.example/inbox", "JP Relay", 1700000100000, false],
        store,
      );
      assertJsonSafeFlatValue(subUrlRes);
      expect(subUrlRes.ok).toBe(true);
      expect(subUrlRes.status).toBe("connected");

      const subAddrRes = await federationHandlers.federationSubscribeRelay(
        ["@relay@relay.example", "Actor Relay", 1700000200000, false],
        store,
      );
      expect(subAddrRes.ok).toBe(true);

      const suspendedSub = await federationHandlers.federationSubscribeRelay(
        ["https://spam.example/inbox", "Spam", 1700000300000, false],
        store,
      );
      expect(suspendedSub.ok).toBe(false);
      expect(suspendedSub.error).toContain("停止");

      const relaysData = await federationHandlers.federationLoadRelays([1, false], store);
      assertJsonSafeFlatValue(relaysData);
      expect(relaysData.error).toBe("");
      expect(relaysData.relays.length).toBeGreaterThanOrEqual(3); // 2 added + 1 bot actor from following
      expect(relaysData.connectedCount).toBeGreaterThanOrEqual(3);

      const testRes = await federationHandlers.federationTestRelay(
        ["relay:https://relay.ja.example/inbox", 1700000400000, false],
        store,
      );
      expect(testRes.ok).toBe(true);
      expect(testRes.status).toBe("connected");

      const unsubRes = await federationHandlers.federationUnsubscribeRelay(
        ["relay:@relay@relay.example"],
        store,
      );
      expect(unsubRes.ok).toBe(true);
      expect(calls.at(-1)?.path).toBe(
        "/tokuly.federation.v1.FederationService/UnfollowRemoteAccount",
      );

      // 5. Domains: admin view, search/filter, hide/unhide, set rule
      const domainsAll = await federationHandlers.federationLoadDomains(
        [1, "", "all", false],
        store,
      );
      assertJsonSafeFlatValue(domainsAll);
      expect(domainsAll.adminAvailable).toBe(true);
      expect(domainsAll.totalCount).toBeGreaterThanOrEqual(4);
      expect(domainsAll.actions).toHaveLength(1);
      const mastodon = domainsAll.domains.find((d) => d.host === "mastodon.social");
      expect(mastodon).toMatchObject({
        accountCount: 120,
        followerCount: 15,
        followingCount: 9,
        interactionCount: 440,
        policy: "none",
      });

      const domainsSilence = await federationHandlers.federationLoadDomains(
        [1, "noi", "silence", false],
        store,
      );
      expect(domainsSilence.domains.map((d) => d.host)).toEqual(["noisy.example"]);

      const hideRes = await federationHandlers.federationHideDomain(
        ["mastodon.social", true, false],
        store,
      );
      expect(hideRes).toMatchObject({ ok: true, host: "mastodon.social", hidden: true });

      const unhideRes = await federationHandlers.federationHideDomain(
        ["mastodon.social", false, false],
        store,
      );
      expect(unhideRes).toMatchObject({ ok: true, host: "mastodon.social", hidden: false });

      const personalBlockRes = await federationHandlers.federationSetDomainRule(
        ["bad.example", "block_personal", "spam", 1700000500000, false],
        store,
      );
      expect(personalBlockRes).toMatchObject({
        ok: true,
        host: "bad.example",
        hidden: true,
        personalRule: "blocked",
      });

      const adminLimitRes = await federationHandlers.federationSetDomainRule(
        ["noisy.example", "limit", "Rate abuse", 1700000600000, false],
        store,
      );
      expect(adminLimitRes).toMatchObject({ ok: true, host: "noisy.example", policy: "limit" });
      expect(calls.at(-1)?.body).toEqual({
        host: "noisy.example",
        policy: InstancePolicy.LIMIT,
        reason: "Rate abuse",
      });

      // 6. Non-moderator fallback when FederationAdminService returns 403 FORBIDDEN
      adminForbidden = true;
      const nonAdminDomains = await federationHandlers.federationLoadDomains(
        [1, "", "all", false],
        store,
      );
      assertJsonSafeFlatValue(nonAdminDomains);
      expect(nonAdminDomains.error).toBe("");
      expect(nonAdminDomains.adminAvailable).toBe(false);
      expect(nonAdminDomains.domains.some((d) => d.host === "muted.example")).toBe(true);
      expect(nonAdminDomains.domains.some((d) => d.host === "bad.example")).toBe(true);

      // 7. Verify runForget() resets all in-memory runtime state cleanly
      expect(getFederationRuntimeSnapshotForTests().relayUrls.length).toBeGreaterThan(0);
      runForget();
      expect(getFederationRuntimeSnapshotForTests()).toEqual({
        accountKey: "",
        enabled: false,
        lastLookupAddress: "",
        mutedActors: [],
        relayUrls: [],
        domainPrefHosts: [],
        adminAvailable: false,
      });
    } finally {
      server.stop(true);
    }
  });

  it("enforces isMinor restrictions across federation, lookup, relays, and domain allowlist/unhide", async () => {
    let serverCalledForBlockedAction = false;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.federation.v1.FederationService/GetFederationSettings") {
          const bytes = toBinary(
            GetFederationSettingsResponseSchema,
            create(GetFederationSettingsResponseSchema, {
              settings: {
                enabled: false,
                unavailableReason: FederationUnavailableReason.MINOR,
                address: "",
                actorUrl: "",
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }
        if (url.pathname === "/tokuly.federation.v1.FederationService/HideRemoteServer") {
          const bytes = toBinary(
            HideRemoteServerResponseSchema,
            create(HideRemoteServerResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }
        if (
          url.pathname === "/tokuly.federation.v1.FederationService/ListRemoteFollowing" ||
          url.pathname === "/tokuly.federation.v1.FederationService/ListRemoteFollowers" ||
          url.pathname === "/tokuly.federation.v1.FederationService/ListHiddenRemoteServers"
        ) {
          return new Response(new Uint8Array(0), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }
        if (url.pathname === "/tokuly.federation.v1.FederationAdminService/ListInstances") {
          return new Response(JSON.stringify({ code: "permission_denied", message: "FORBIDDEN" }), {
            status: 403,
            headers: { "content-type": "application/json", "x-tokuly-error": "FORBIDDEN" },
          });
        }
        if (url.pathname === "/tokuly.federation.v1.FederationService/UpdateFederationSettings") {
          const bytes = toBinary(
            UpdateFederationSettingsResponseSchema,
            create(UpdateFederationSettingsResponseSchema, {
              settings: { enabled: false },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }
        serverCalledForBlockedAction = true;
        return new Response("should not be called", { status: 400 });
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin, "u_minor", "minor15");

      const home = await federationHandlers.federationLoadHome([1, true], store);
      expect(home.minorRestricted).toBe(true);
      expect(home.canToggle).toBe(false);
      expect(home.enabled).toBe(false);
      expect(home.deliveryStatus).toBe("minor_restricted");

      const enableMinor = await federationHandlers.federationToggleEnabled([true, true], store);
      expect(enableMinor.ok).toBe(false);
      expect(enableMinor.error).toContain("18歳未満");

      const disableMinor = await federationHandlers.federationToggleEnabled([false, true], store);
      expect(disableMinor.ok).toBe(true);

      const rotateMinor = await federationHandlers.federationRotateKey([true], store);
      expect(rotateMinor.ok).toBe(false);

      const lookupMinor = await federationHandlers.federationLookupAccount(
        ["@alice@mastodon.social", true],
        store,
      );
      expect(lookupMinor.ok).toBe(false);
      expect(lookupMinor.minorRestricted).toBe(true);

      const followMinor = await federationHandlers.federationFollowRemote(
        ["https://mastodon.social/users/alice", true],
        store,
      );
      expect(followMinor.ok).toBe(false);

      const subRelayMinor = await federationHandlers.federationSubscribeRelay(
        ["https://relay.example/inbox", "", 1700000000000, true],
        store,
      );
      expect(subRelayMinor.ok).toBe(false);

      const testRelayMinor = await federationHandlers.federationTestRelay(
        ["relay:https://relay.example/inbox", 1700000000000, true],
        store,
      );
      expect(testRelayMinor.ok).toBe(false);

      const unhideMinor = await federationHandlers.federationHideDomain(
        ["adult.example", false, true],
        store,
      );
      expect(unhideMinor.ok).toBe(false);

      const allowMinor = await federationHandlers.federationSetDomainRule(
        ["adult.example", "allow", "", 1700000000000, true],
        store,
      );
      expect(allowMinor.ok).toBe(false);

      // Protective hiding remains allowed for minors
      const hideMinor = await federationHandlers.federationHideDomain(
        ["adult.example", true, true],
        store,
      );
      expect(hideMinor.ok).toBe(true);
      expect(hideMinor.hidden).toBe(true);

      expect(serverCalledForBlockedAction).toBe(false);
    } finally {
      server.stop(true);
    }
  });

  it("handles unauthenticated store, validation errors, and localized Tokuly error codes cleanly", async () => {
    const emptyStore = createMemoryStore();
    const unauthHome = await federationHandlers.federationLoadHome([1, false], emptyStore);
    assertJsonSafeFlatValue(unauthHome);
    expect(unauthHome.error.length).toBeGreaterThan(0);

    const unauthRelays = await federationHandlers.federationLoadRelays([1, false], emptyStore);
    expect(unauthRelays.error.length).toBeGreaterThan(0);

    const unauthDomains = await federationHandlers.federationLoadDomains(
      [1, "", "all", false],
      emptyStore,
    );
    expect(unauthDomains.error.length).toBeGreaterThan(0);

    const invalidLookup = await federationHandlers.federationLookupAccount(
      ["not-an-address", false],
      emptyStore,
    );
    expect(invalidLookup.ok).toBe(false);
    expect(invalidLookup.error.length).toBeGreaterThan(0);

    const invalidHost = await federationHandlers.federationHideDomain(
      ["bad host/path", true, false],
      emptyStore,
    );
    expect(invalidHost.ok).toBe(false);

    const invalidRelay = await federationHandlers.federationSubscribeRelay(
      ["ftp://relay.example", "", 1700000000000, false],
      emptyStore,
    );
    expect(invalidRelay.ok).toBe(false);

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.federation.v1.FederationService/LookUpRemoteAccount") {
          return new Response(
            JSON.stringify({ code: "failed_precondition", message: "FEDERATION_OFF" }),
            {
              status: 400,
              headers: { "content-type": "application/json", "x-tokuly-error": "FEDERATION_OFF" },
            },
          );
        }
        return new Response(JSON.stringify({ code: "permission_denied", message: "FORBIDDEN" }), {
          status: 403,
          headers: { "content-type": "application/json", "x-tokuly-error": "FORBIDDEN" },
        });
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      const offLookup = await federationHandlers.federationLookupAccount(
        ["@alice@mastodon.social", false],
        store,
      );
      expect(offLookup.ok).toBe(false);
      expect(offLookup.error).toBe(
        "連合がオフになっています。設定をオンにしてから試してください。",
      );

      const forbiddenPolicy = await federationHandlers.federationSetDomainRule(
        ["bad.example", "suspend", "spam", 1700000000000, false],
        store,
      );
      expect(forbiddenPolicy.ok).toBe(false);
      expect(forbiddenPolicy.error).toBe("この操作にはモデレーター権限が必要です。");
    } finally {
      server.stop(true);
    }
  });

  it("rethrows Exact bake errors instead of swallowing them", async () => {
    const store = createAuthedStore("http://127.0.0.1:9");
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw Object.assign(new Error("bake boundary"), { code: "bake" });
    }) as unknown as typeof fetch;

    try {
      await expect(federationHandlers.federationLoadHome([1, false], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        federationHandlers.federationToggleEnabled([true, false], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(federationHandlers.federationRotateKey([false], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        federationHandlers.federationLookupAccount(["@alice@mastodon.social", false], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationFollowRemote(
          ["https://mastodon.social/users/alice", false],
          store,
        ),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationUnfollowRemote(["https://mastodon.social/users/alice"], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationSetRemoteBlock(
          ["https://mastodon.social/users/alice", true],
          store,
        ),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationSetRemoteMute(
          ["https://mastodon.social/users/alice", true],
          store,
        ),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationRemoveFollower(["rf_1", false], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationReportRemoteAccount(["ra_1", "spam", "bad", false], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationLoadRelays([1, false], store),
      ).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        federationHandlers.federationSubscribeRelay(
          ["https://relay.example/inbox", "Relay", 1700000000000, false],
          store,
        ),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationUnsubscribeRelay(["relay:https://relay.example/inbox"], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationTestRelay(
          ["relay:https://relay.example/inbox", 1700000000000, false],
          store,
        ),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationLoadDomains([1, "", "all", false], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationHideDomain(["mastodon.social", true, false], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        federationHandlers.federationSetDomainRule(
          ["mastodon.social", "silence", "reason", 1700000000000, false],
          store,
        ),
      ).rejects.toMatchObject({ code: "bake" });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
