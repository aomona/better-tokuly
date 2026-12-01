import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  CancelSpaceRequestSchema,
  CancelSpaceResponseSchema,
  CreateHangoutRequestSchema,
  CreateHangoutResponseSchema,
  CreateSpaceRequestSchema,
  CreateSpaceResponseSchema,
  DeleteHangoutRequestSchema,
  DeleteHangoutResponseSchema,
  DeleteSpaceRequestSchema,
  DeleteSpaceResponseSchema,
  EndSpaceRequestSchema,
  EndSpaceResponseSchema,
  GetHangoutRequestSchema,
  GetHangoutResponseSchema,
  GetSpaceRequestSchema,
  GetSpaceResponseSchema,
  GetSpacesConfigResponseSchema,
  HangoutMemberState,
  InviteToStageRequestSchema,
  InviteToStageResponseSchema,
  JoinHangoutRequestSchema,
  JoinHangoutResponseSchema,
  JoinSpaceRequestSchema,
  JoinSpaceResponseSchema,
  LeaveHangoutRequestSchema,
  LeaveHangoutResponseSchema,
  LeaveSpaceRequestSchema,
  LeaveSpaceResponseSchema,
  ListFriendsInRoomsResponseSchema,
  ListHangoutsResponseSchema,
  ListLiveSpacesRequestSchema,
  ListLiveSpacesResponseSchema,
  ListMySpacesResponseSchema,
  ListParticipantsRequestSchema,
  ListParticipantsResponseSchema,
  ListPopularTagsResponseSchema,
  ListUpcomingSpacesRequestSchema,
  ListUpcomingSpacesResponseSchema,
  LiveScope,
  MoveToAudienceRequestSchema,
  MoveToAudienceResponseSchema,
  MuteSpeakerRequestSchema,
  MuteSpeakerResponseSchema,
  QuitHangoutRequestSchema,
  QuitHangoutResponseSchema,
  RemoveParticipantRequestSchema,
  RemoveParticipantResponseSchema,
  RespondToHangoutInviteRequestSchema,
  RespondToHangoutInviteResponseSchema,
  RespondToStageInviteRequestSchema,
  RespondToStageInviteResponseSchema,
  SendReactionRequestSchema,
  SendReactionResponseSchema,
  SetCohostRequestSchema,
  SetCohostResponseSchema,
  SetHandRaisedRequestSchema,
  SetHandRaisedResponseSchema,
  SetHangoutMutedRequestSchema,
  SetHangoutMutedResponseSchema,
  SetPinRequestSchema,
  SetPinResponseSchema,
  SetReminderRequestSchema,
  SetReminderResponseSchema,
  SpaceAudience,
  SpaceEndReason,
  SpaceRole,
  SpaceState,
  StartSpaceRequestSchema,
  StartSpaceResponseSchema,
  TransferHostRequestSchema,
  TransferHostResponseSchema,
  UnbanUserRequestSchema,
  UnbanUserResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/spaces/v1/spaces_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getSpacesRuntimeSnapshotForTests, spacesHandlers } from "../features/spaces.ts";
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
  token = "tok_spaces_test",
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
      refreshToken: "ref_spaces_test",
      sessionId: "sess_spaces_1",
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

function protoResponse<T extends { readonly typeName: string }>(
  schema: Parameters<typeof toBinary>[0] & T,
  msg: Parameters<typeof toBinary>[1],
): Response {
  const bytes = toBinary(schema, msg);
  return new Response(bytes.slice(), {
    status: 200,
    headers: { "content-type": "application/proto" },
  });
}

describe("spaces data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports the complete set of uniquely prefixed spacesHandlers", () => {
    expect(Object.keys(spacesHandlers).sort()).toEqual([
      "spacesCreate",
      "spacesJoin",
      "spacesLeave",
      "spacesLoadDetail",
      "spacesLoadList",
      "spacesManageRoom",
      "spacesRespondStageInvite",
      "spacesSendReaction",
      "spacesSetHandRaised",
      "spacesSetPin",
      "spacesStageControl",
      "spacesToggleLocalMic",
    ]);
  });

  it("loads spaces/hangouts lists, creates spaces with minor safety clamp, manages room stage/reactions/pin, and cleans up via runForget", async () => {
    const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
    const tsStart = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    const tsEnd = create(TimestampSchema, { seconds: 1700001800n, nanos: 0 });
    const tsFuture = create(TimestampSchema, { seconds: 1700050000n, nanos: 0 });

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_spaces_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/GetSpacesConfig") {
          return protoResponse(
            GetSpacesConfigResponseSchema,
            create(GetSpacesConfigResponseSchema, {
              config: {
                audioEnabled: true,
                maxSpeakers: 10,
                maxCohosts: 2,
                maxListeners: 500,
                maxTitleLength: 80,
                maxTags: 5,
                maxScheduleDays: 14,
                hostGraceSeconds: 180,
                maxHangouts: 10,
                maxHangoutMembers: 20,
              },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/ListLiveSpaces") {
          const decoded = fromBinary(ListLiveSpacesRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { scope: decoded.scope, tag: decoded.tag },
          });
          if (decoded.scope === LiveScope.FRIENDS) {
            return protoResponse(
              ListLiveSpacesResponseSchema,
              create(ListLiveSpacesResponseSchema, {
                spaces: [
                  {
                    id: "sp_friend_1",
                    title: "放課後ゆるトーク",
                    tags: ["雑談"],
                    language: "ja",
                    audience: SpaceAudience.FRIENDS,
                    state: SpaceState.LIVE,
                    host: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    listenerCount: 6,
                    speakerCount: 2,
                    friendsInside: [{ id: "u_alice", handle: "alice", displayName: "Alice" }],
                    startedAt: tsStart,
                  },
                ],
              }),
            );
          }
          return protoResponse(
            ListLiveSpacesResponseSchema,
            create(ListLiveSpacesResponseSchema, {
              spaces: [
                // Duplicate of friend room should be deduplicated
                {
                  id: "sp_friend_1",
                  title: "放課後ゆるトーク",
                  tags: ["雑談"],
                  audience: SpaceAudience.PUBLIC,
                  state: SpaceState.LIVE,
                  host: { id: "u_alice", handle: "alice", displayName: "Alice" },
                },
                {
                  id: "sp_pub_1",
                  title: "ゲーム音楽を語る会",
                  tags: ["音楽", "ゲーム"],
                  language: "ja",
                  audience: SpaceAudience.PUBLIC,
                  state: SpaceState.LIVE,
                  host: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  listenerCount: 42,
                  speakerCount: 3,
                  startedAt: tsStart,
                },
              ],
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/ListUpcomingSpaces") {
          const decoded = fromBinary(ListUpcomingSpacesRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { tag: decoded.tag, remindersOnly: decoded.remindersOnly },
          });
          return protoResponse(
            ListUpcomingSpacesResponseSchema,
            create(ListUpcomingSpacesResponseSchema, {
              spaces: [
                {
                  id: "sp_up_1",
                  title: "明日の勉強会",
                  tags: ["勉強"],
                  audience: SpaceAudience.FRIENDS,
                  state: SpaceState.SCHEDULED,
                  host: { id: "u_me", handle: "me", displayName: "Me" },
                  scheduledAt: tsFuture,
                  reminderCount: 4,
                  viewer: {
                    inside: false,
                    role: SpaceRole.HOST,
                    handRaised: false,
                    stageInvited: false,
                    reminderSet: true,
                    invited: false,
                  },
                },
              ],
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/ListMySpaces") {
          return protoResponse(
            ListMySpacesResponseSchema,
            create(ListMySpacesResponseSchema, {
              spaces: [
                {
                  id: "sp_my_ended",
                  title: "昨日の雑談",
                  audience: SpaceAudience.FRIENDS,
                  state: SpaceState.ENDED,
                  endReason: SpaceEndReason.HOST_ENDED,
                  host: { id: "u_me", handle: "me", displayName: "Me" },
                  startedAt: tsStart,
                  endedAt: tsEnd,
                  peakListeners: 12,
                  totalListeners: 20,
                },
              ],
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/ListPopularTags") {
          return protoResponse(
            ListPopularTagsResponseSchema,
            create(ListPopularTagsResponseSchema, {
              tags: [{ tag: "雑談", spaceCount: 5, listenerCount: 88 }],
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/ListFriendsInRooms") {
          return protoResponse(
            ListFriendsInRoomsResponseSchema,
            create(ListFriendsInRoomsResponseSchema, {
              friends: [
                {
                  user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  spaceId: "sp_friend_1",
                  hangoutId: "",
                  title: "放課後ゆるトーク",
                  emoji: "",
                  role: SpaceRole.HOST,
                  since: tsStart,
                },
              ],
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.HangoutService/ListHangouts") {
          return protoResponse(
            ListHangoutsResponseSchema,
            create(ListHangoutsResponseSchema, {
              hangouts: [
                {
                  id: "hg_1",
                  name: "いつメン",
                  emoji: "☕",
                  owner: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  membersCanInvite: true,
                  memberCount: 3,
                  insideCount: 1,
                  members: [
                    {
                      user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                      state: HangoutMemberState.MEMBER,
                      owner: true,
                      inside: true,
                      insideSince: tsStart,
                    },
                    {
                      user: { id: "u_me", handle: "me", displayName: "Me" },
                      state: HangoutMemberState.MEMBER,
                      owner: false,
                      inside: false,
                    },
                  ],
                  lastActiveAt: tsStart,
                  viewer: {
                    state: HangoutMemberState.MEMBER,
                    owner: false,
                    inside: false,
                    muted: false,
                    canInvite: true,
                  },
                },
              ],
              invitations: [
                {
                  id: "hg_inv_1",
                  name: "ゲーム部",
                  emoji: "🎮",
                  owner: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  memberCount: 4,
                  insideCount: 0,
                  viewer: {
                    state: HangoutMemberState.INVITED,
                    owner: false,
                    inside: false,
                    muted: false,
                    canInvite: false,
                  },
                },
              ],
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/CreateSpace") {
          const decoded = fromBinary(CreateSpaceRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: {
              title: decoded.title,
              tags: decoded.tags,
              language: decoded.language,
              audience: decoded.audience,
              hasSchedule: Boolean(decoded.scheduledAt),
            },
          });
          const isScheduled = Boolean(decoded.scheduledAt);
          return protoResponse(
            CreateSpaceResponseSchema,
            create(CreateSpaceResponseSchema, {
              space: {
                id: isScheduled ? "sp_sched_created" : "sp_live_created",
                title: decoded.title,
                tags: decoded.tags,
                language: decoded.language,
                audience: decoded.audience,
                state: isScheduled ? SpaceState.SCHEDULED : SpaceState.LIVE,
                host: { id: "u_me", handle: "me", displayName: "Me" },
                scheduledAt: decoded.scheduledAt,
              },
              credentials: isScheduled
                ? undefined
                : {
                    url: "wss://lk.example",
                    room: "space_sp_live_created",
                    token: "lk_tok_host",
                    canPublish: true,
                    expiresAt: tsFuture,
                  },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.HangoutService/CreateHangout") {
          const decoded = fromBinary(CreateHangoutRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: {
              name: decoded.name,
              emoji: decoded.emoji,
              membersCanInvite: decoded.membersCanInvite,
            },
          });
          return protoResponse(
            CreateHangoutResponseSchema,
            create(CreateHangoutResponseSchema, {
              hangout: {
                id: "hg_created_1",
                name: decoded.name,
                emoji: decoded.emoji || "🛋️",
                owner: { id: "u_me", handle: "me", displayName: "Me" },
                membersCanInvite: decoded.membersCanInvite,
                memberCount: 1,
                insideCount: 0,
              },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/GetSpace") {
          const decoded = fromBinary(GetSpaceRequestSchema, raw);
          if (decoded.spaceId === "hg_1") {
            return new Response(JSON.stringify({ code: "not_found", message: "SPACE_NOT_FOUND" }), {
              status: 404,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "SPACE_NOT_FOUND",
              },
            });
          }
          return protoResponse(
            GetSpaceResponseSchema,
            create(GetSpaceResponseSchema, {
              space: {
                id: decoded.spaceId,
                title: "放課後ゆるトーク",
                tags: ["雑談", "勉強"],
                language: "ja",
                audience: SpaceAudience.FRIENDS,
                state: SpaceState.LIVE,
                host: { id: "u_me", handle: "me", displayName: "Me" },
                listenerCount: 5,
                speakerCount: 2,
                handCount: 1,
                pin: { text: "今日のトピックは文化祭！", url: "https://example.com/topic" },
                startedAt: tsStart,
                stage: [
                  {
                    user: { id: "u_me", handle: "me", displayName: "Me" },
                    role: SpaceRole.HOST,
                    joinedAt: tsStart,
                  },
                ],
                viewer: {
                  inside: true,
                  role: SpaceRole.HOST,
                  handRaised: false,
                  stageInvited: false,
                  reminderSet: false,
                  invited: false,
                },
              },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/ListParticipants") {
          const decoded = fromBinary(ListParticipantsRequestSchema, raw);
          calls.push({ path: url.pathname, body: { spaceId: decoded.spaceId } });
          return protoResponse(
            ListParticipantsResponseSchema,
            create(ListParticipantsResponseSchema, {
              participants: [
                {
                  user: { id: "u_me", handle: "me", displayName: "Me" },
                  role: SpaceRole.HOST,
                  joinedAt: tsStart,
                },
                {
                  user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  role: SpaceRole.SPEAKER,
                  joinedAt: tsStart,
                },
                {
                  user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  role: SpaceRole.LISTENER,
                  handRaisedAt: tsStart,
                },
                {
                  user: { id: "u_carol", handle: "carol", displayName: "Carol" },
                  role: SpaceRole.LISTENER,
                  stageInvited: true,
                },
              ],
              hiddenCount: 2,
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.HangoutService/GetHangout") {
          const decoded = fromBinary(GetHangoutRequestSchema, raw);
          return protoResponse(
            GetHangoutResponseSchema,
            create(GetHangoutResponseSchema, {
              hangout: {
                id: decoded.hangoutId,
                name: "いつメン",
                emoji: "☕",
                owner: { id: "u_alice", handle: "alice", displayName: "Alice" },
                membersCanInvite: true,
                memberCount: 2,
                insideCount: 1,
                members: [
                  {
                    user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    state: HangoutMemberState.MEMBER,
                    owner: true,
                    inside: true,
                    insideSince: tsStart,
                  },
                  {
                    user: { id: "u_me", handle: "me", displayName: "Me" },
                    state: HangoutMemberState.MEMBER,
                    owner: false,
                    inside: false,
                  },
                ],
                viewer: {
                  state: HangoutMemberState.MEMBER,
                  owner: false,
                  inside: false,
                  muted: false,
                  canInvite: true,
                },
              },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/JoinSpace") {
          const decoded = fromBinary(JoinSpaceRequestSchema, raw);
          return protoResponse(
            JoinSpaceResponseSchema,
            create(JoinSpaceResponseSchema, {
              space: { id: decoded.spaceId, state: SpaceState.LIVE },
              credentials: {
                url: "wss://lk.example",
                room: `room_${decoded.spaceId}`,
                token: "lk_tok_listener",
                canPublish: false,
                expiresAt: tsFuture,
              },
              me: {
                user: { id: "u_me", handle: "me", displayName: "Me" },
                role: SpaceRole.LISTENER,
              },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/LeaveSpace") {
          fromBinary(LeaveSpaceRequestSchema, raw);
          return protoResponse(LeaveSpaceResponseSchema, create(LeaveSpaceResponseSchema, {}));
        }

        if (url.pathname === "/tokuly.spaces.v1.HangoutService/JoinHangout") {
          const decoded = fromBinary(JoinHangoutRequestSchema, raw);
          return protoResponse(
            JoinHangoutResponseSchema,
            create(JoinHangoutResponseSchema, {
              hangout: { id: decoded.hangoutId, insideCount: 2 },
              credentials: {
                url: "wss://lk.example",
                room: `hg_${decoded.hangoutId}`,
                token: "lk_tok_hg",
                canPublish: true,
                expiresAt: tsFuture,
              },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.HangoutService/LeaveHangout") {
          fromBinary(LeaveHangoutRequestSchema, raw);
          return protoResponse(LeaveHangoutResponseSchema, create(LeaveHangoutResponseSchema, {}));
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/SetHandRaised") {
          const decoded = fromBinary(SetHandRaisedRequestSchema, raw);
          return protoResponse(
            SetHandRaisedResponseSchema,
            create(SetHandRaisedResponseSchema, {
              me: {
                role: SpaceRole.LISTENER,
                handRaisedAt: decoded.raised ? tsStart : undefined,
              },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/RespondToStageInvite") {
          const decoded = fromBinary(RespondToStageInviteRequestSchema, raw);
          return protoResponse(
            RespondToStageInviteResponseSchema,
            create(RespondToStageInviteResponseSchema, {
              me: { role: decoded.accept ? SpaceRole.SPEAKER : SpaceRole.LISTENER },
              credentials: decoded.accept
                ? {
                    url: "wss://lk.example",
                    room: "room_stage",
                    token: "lk_tok_spk",
                    canPublish: true,
                  }
                : undefined,
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/InviteToStage") {
          const decoded = fromBinary(InviteToStageRequestSchema, raw);
          calls.push({ path: url.pathname, body: { userId: decoded.userId } });
          return protoResponse(
            InviteToStageResponseSchema,
            create(InviteToStageResponseSchema, { onStage: true }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/MoveToAudience") {
          const decoded = fromBinary(MoveToAudienceRequestSchema, raw);
          calls.push({ path: url.pathname, body: { userId: decoded.userId } });
          return protoResponse(
            MoveToAudienceResponseSchema,
            create(MoveToAudienceResponseSchema, {}),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/MuteSpeaker") {
          fromBinary(MuteSpeakerRequestSchema, raw);
          return protoResponse(
            MuteSpeakerResponseSchema,
            create(MuteSpeakerResponseSchema, { mutedTracks: 1 }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/SetCohost") {
          const decoded = fromBinary(SetCohostRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { userId: decoded.userId, cohost: decoded.cohost },
          });
          return protoResponse(SetCohostResponseSchema, create(SetCohostResponseSchema, {}));
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/TransferHost") {
          fromBinary(TransferHostRequestSchema, raw);
          return protoResponse(TransferHostResponseSchema, create(TransferHostResponseSchema, {}));
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/RemoveParticipant") {
          const decoded = fromBinary(RemoveParticipantRequestSchema, raw);
          calls.push({ path: url.pathname, body: { userId: decoded.userId, ban: decoded.ban } });
          return protoResponse(
            RemoveParticipantResponseSchema,
            create(RemoveParticipantResponseSchema, {}),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/UnbanUser") {
          fromBinary(UnbanUserRequestSchema, raw);
          return protoResponse(UnbanUserResponseSchema, create(UnbanUserResponseSchema, {}));
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/SendReaction") {
          const decoded = fromBinary(SendReactionRequestSchema, raw);
          expect(decoded.nonce).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
          calls.push({ path: url.pathname, body: { emoji: decoded.emoji, nonce: decoded.nonce } });
          return protoResponse(SendReactionResponseSchema, create(SendReactionResponseSchema, {}));
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/SetPin") {
          const decoded = fromBinary(SetPinRequestSchema, raw);
          calls.push({ path: url.pathname, body: { text: decoded.text, url: decoded.url } });
          return protoResponse(
            SetPinResponseSchema,
            create(SetPinResponseSchema, {
              space: { id: decoded.spaceId, state: SpaceState.LIVE },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/StartSpace") {
          const decoded = fromBinary(StartSpaceRequestSchema, raw);
          return protoResponse(
            StartSpaceResponseSchema,
            create(StartSpaceResponseSchema, {
              space: { id: decoded.spaceId, state: SpaceState.LIVE },
              credentials: {
                url: "wss://lk.example",
                room: `room_${decoded.spaceId}`,
                token: "lk_started",
                canPublish: true,
              },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/CancelSpace") {
          const decoded = fromBinary(CancelSpaceRequestSchema, raw);
          return protoResponse(
            CancelSpaceResponseSchema,
            create(CancelSpaceResponseSchema, {
              space: { id: decoded.spaceId, state: SpaceState.CANCELLED },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/EndSpace") {
          const decoded = fromBinary(EndSpaceRequestSchema, raw);
          return protoResponse(
            EndSpaceResponseSchema,
            create(EndSpaceResponseSchema, {
              space: { id: decoded.spaceId, state: SpaceState.ENDED },
            }),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/DeleteSpace") {
          fromBinary(DeleteSpaceRequestSchema, raw);
          return protoResponse(DeleteSpaceResponseSchema, create(DeleteSpaceResponseSchema, {}));
        }

        if (url.pathname === "/tokuly.spaces.v1.SpaceService/SetReminder") {
          fromBinary(SetReminderRequestSchema, raw);
          return protoResponse(SetReminderResponseSchema, create(SetReminderResponseSchema, {}));
        }

        if (url.pathname === "/tokuly.spaces.v1.HangoutService/RespondToHangoutInvite") {
          fromBinary(RespondToHangoutInviteRequestSchema, raw);
          return protoResponse(
            RespondToHangoutInviteResponseSchema,
            create(RespondToHangoutInviteResponseSchema, {}),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.HangoutService/SetHangoutMuted") {
          fromBinary(SetHangoutMutedRequestSchema, raw);
          return protoResponse(
            SetHangoutMutedResponseSchema,
            create(SetHangoutMutedResponseSchema, {}),
          );
        }

        if (url.pathname === "/tokuly.spaces.v1.HangoutService/QuitHangout") {
          fromBinary(QuitHangoutRequestSchema, raw);
          return protoResponse(QuitHangoutResponseSchema, create(QuitHangoutResponseSchema, {}));
        }

        if (url.pathname === "/tokuly.spaces.v1.HangoutService/DeleteHangout") {
          fromBinary(DeleteHangoutRequestSchema, raw);
          return protoResponse(
            DeleteHangoutResponseSchema,
            create(DeleteHangoutResponseSchema, {}),
          );
        }

        return new Response("not found", { status: 404 });
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      // 1. Discover list loads live spaces (friends + deduplicated public), hangouts, upcoming, tags, friends-in-rooms
      const discover = await spacesHandlers.spacesLoadList(
        ["discover", "", false, false, 1],
        store,
      );
      assertJsonSafeFlatValue(discover);
      expect(discover.error).toBe("");
      expect(discover.audioEnabled).toBe(true);
      expect(discover.friendSpaces).toHaveLength(1);
      expect(discover.publicSpaces).toHaveLength(1); // sp_friend_1 deduplicated
      expect(discover.publicSpaces[0]?.id).toBe("sp_pub_1");
      expect(discover.hangouts).toHaveLength(1);
      expect(discover.hangoutInvitations).toHaveLength(1);
      expect(discover.friendsInRooms).toHaveLength(1);
      expect(discover.popularTags[0]?.tag).toBe("雑談");

      // Hangouts, upcoming, mine modes
      const hangoutsMode = await spacesHandlers.spacesLoadList(
        ["hangouts", "", false, false, 1],
        store,
      );
      assertJsonSafeFlatValue(hangoutsMode);
      expect(hangoutsMode.hangouts).toHaveLength(1);
      expect(hangoutsMode.hangoutInvitations).toHaveLength(1);

      const upcomingMode = await spacesHandlers.spacesLoadList(
        ["upcoming", "#勉強", true, false, 1],
        store,
      );
      assertJsonSafeFlatValue(upcomingMode);
      expect(upcomingMode.upcomingSpaces[0]?.id).toBe("sp_up_1");

      const mineMode = await spacesHandlers.spacesLoadList(["mine", "", false, false, 1], store);
      assertJsonSafeFlatValue(mineMode);
      expect(mineMode.mySpaces[0]?.state).toBe("ended");

      // 2. Minor safety: requesting "public" when isMinor === true clamps to SpaceAudience.FRIENDS
      const minorCreated = await spacesHandlers.spacesCreate(
        [
          "space",
          "放課後の雑談",
          "#雑談 #ゲーム",
          "ja",
          "public",
          0,
          1700000000000,
          "",
          true,
          true,
        ],
        store,
      );
      assertJsonSafeFlatValue(minorCreated);
      expect(minorCreated.ok).toBe(true);
      expect(minorCreated.audience).toBe("friends");
      expect(minorCreated.audienceClamped).toBe(true);
      expect(minorCreated.message).toContain("未成年保護モード");
      expect(calls.at(-1)?.body).toMatchObject({
        title: "放課後の雑談",
        tags: ["雑談", "ゲーム"],
        audience: SpaceAudience.FRIENDS,
      });

      // Adult can host public & scheduled space
      const adultSched = await spacesHandlers.spacesCreate(
        ["space", "明日の音楽会", "音楽", "ja", "public", 30, 1700000000000, "", true, false],
        store,
      );
      assertJsonSafeFlatValue(adultSched);
      expect(adultSched.ok).toBe(true);
      expect(adultSched.audience).toBe("public");
      expect(adultSched.audienceClamped).toBe(false);
      expect(adultSched.state).toBe("scheduled");
      expect(calls.at(-1)?.body).toMatchObject({
        audience: SpaceAudience.PUBLIC,
        hasSchedule: true,
      });

      // Creating a Hangout
      const hangoutCreated = await spacesHandlers.spacesCreate(
        ["hangout", "深夜作業部屋", "", "ja", "friends", 0, 1700000000000, "🌙", true, true],
        store,
      );
      assertJsonSafeFlatValue(hangoutCreated);
      expect(hangoutCreated).toMatchObject({
        ok: true,
        kind: "hangout",
        itemId: "hg_created_1",
      });

      // 3. Load Space detail & Hangout detail
      const spaceDetail = await spacesHandlers.spacesLoadDetail(
        ["sp_live_created", false, 1],
        store,
      );
      assertJsonSafeFlatValue(spaceDetail);
      expect(spaceDetail.found).toBe(true);
      expect(spaceDetail.kind).toBe("space");
      expect(spaceDetail.speakers.map((s) => s.userId)).toEqual(["u_me", "u_alice"]);
      expect(spaceDetail.raisedHands.map((h) => h.userId)).toEqual(["u_bob"]);
      expect(spaceDetail.listeners.map((l) => l.userId)).toEqual(["u_bob", "u_carol"]);
      expect(spaceDetail.hiddenListenerCount).toBe(2);
      expect(spaceDetail.pinText).toBe("今日のトピックは文化祭！");
      expect(spaceDetail.audioRoom).toBe("space_sp_live_created");

      const hangoutDetail = await spacesHandlers.spacesLoadDetail(["hg_1", false, 1], store);
      assertJsonSafeFlatValue(hangoutDetail);
      expect(hangoutDetail.found).toBe(true);
      expect(hangoutDetail.kind).toBe("hangout");
      expect(hangoutDetail.speakers.map((s) => s.userId)).toEqual(["u_alice"]);
      expect(hangoutDetail.listeners.map((l) => l.userId)).toEqual(["u_me"]);

      // 4. Join / Leave / Mic / Hand / Stage controls
      const joinSpaceRes = await spacesHandlers.spacesJoin(["space", "sp_pub_1"], store);
      assertJsonSafeFlatValue(joinSpaceRes);
      expect(joinSpaceRes).toMatchObject({
        ok: true,
        isInside: true,
        audioRoom: "room_sp_pub_1",
        localMicMuted: true,
      });

      const micRes = await spacesHandlers.spacesToggleLocalMic(["sp_pub_1", false], store);
      expect(micRes.localMicMuted).toBe(false);

      const handRes = await spacesHandlers.spacesSetHandRaised(["sp_pub_1", true], store);
      expect(handRes).toMatchObject({ ok: true, handRaised: true });

      const inviteReply = await spacesHandlers.spacesRespondStageInvite(["sp_pub_1", true], store);
      expect(inviteReply).toMatchObject({ ok: true, myRole: "speaker", audioCanPublish: true });

      const promoteRes = await spacesHandlers.spacesStageControl(
        ["invite_stage", "sp_pub_1", "u_bob"],
        store,
      );
      expect(promoteRes.ok).toBe(true);

      const muteRes = await spacesHandlers.spacesStageControl(
        ["mute", "sp_pub_1", "u_alice"],
        store,
      );
      expect(muteRes.ok).toBe(true);

      const demoteRes = await spacesHandlers.spacesStageControl(
        ["to_audience", "sp_pub_1", "u_alice"],
        store,
      );
      expect(demoteRes.ok).toBe(true);

      const cohostRes = await spacesHandlers.spacesStageControl(
        ["make_cohost", "sp_pub_1", "u_alice"],
        store,
      );
      expect(cohostRes.ok).toBe(true);

      const kickRes = await spacesHandlers.spacesStageControl(
        ["kick", "sp_pub_1", "u_carol"],
        store,
      );
      expect(kickRes.ok).toBe(true);

      const banRes = await spacesHandlers.spacesStageControl(["ban", "sp_pub_1", "u_carol"], store);
      expect(banRes.ok).toBe(true);

      const unbanRes = await spacesHandlers.spacesStageControl(
        ["unban", "sp_pub_1", "u_carol"],
        store,
      );
      expect(unbanRes.ok).toBe(true);

      const transferRes = await spacesHandlers.spacesStageControl(
        ["transfer_host", "sp_pub_1", "u_alice"],
        store,
      );
      expect(transferRes.ok).toBe(true);

      // 5. Reaction & Room pin
      const reactRes = await spacesHandlers.spacesSendReaction(
        ["sp_pub_1", "👏", 1700000000000],
        store,
      );
      expect(reactRes.ok).toBe(true);
      expect(getSpacesRuntimeSnapshotForTests().recentReactions).toHaveLength(1);

      const pinRes = await spacesHandlers.spacesSetPin(
        ["sp_pub_1", "ルールを守って話そう", "https://example.com"],
        store,
      );
      expect(pinRes.ok).toBe(true);
      const unpinRes = await spacesHandlers.spacesSetPin(["sp_pub_1", "", ""], store);
      expect(unpinRes.ok).toBe(true);

      // 6. Leave & End & Lifecycle
      const joinHangoutRes = await spacesHandlers.spacesJoin(["hangout", "hg_1"], store);
      expect(joinHangoutRes).toMatchObject({ ok: true, kind: "hangout", isInside: true });
      const leaveHangoutRes = await spacesHandlers.spacesLeave(["hangout", "hg_1"], store);
      expect(leaveHangoutRes).toMatchObject({ ok: true, isInside: false });

      const startRes = await spacesHandlers.spacesManageRoom(
        ["start", "space", "sp_sched_created"],
        store,
      );
      expect(startRes).toMatchObject({ ok: true, state: "live" });
      expect(getSpacesRuntimeSnapshotForTests().activeVenueId).toBe("sp_sched_created");

      const endRes = await spacesHandlers.spacesManageRoom(
        ["end", "space", "sp_sched_created"],
        store,
      );
      expect(endRes).toMatchObject({ ok: true, state: "ended", isInside: false });
      expect(getSpacesRuntimeSnapshotForTests().activeVenueId).toBe("");

      const acceptHg = await spacesHandlers.spacesManageRoom(
        ["accept_hangout", "hangout", "hg_inv_1"],
        store,
      );
      expect(acceptHg.ok).toBe(true);
      const muteHg = await spacesHandlers.spacesManageRoom(
        ["mute_hangout", "hangout", "hg_1"],
        store,
      );
      expect(muteHg.ok).toBe(true);
      const remindRes = await spacesHandlers.spacesManageRoom(
        ["remind_on", "space", "sp_up_1"],
        store,
      );
      expect(remindRes.ok).toBe(true);

      // 7. runForget resets all in-memory state cleanly
      expect(getSpacesRuntimeSnapshotForTests().knownSpaceIds.length).toBeGreaterThan(0);
      runForget();
      expect(getSpacesRuntimeSnapshotForTests()).toEqual({
        accountId: "",
        activeVenueKind: "",
        activeVenueId: "",
        audioUrl: "",
        audioRoom: "",
        audioToken: "",
        audioCanPublish: false,
        audioExpiresAtLabel: "",
        localMicMuted: true,
        knownSpaceIds: [],
        knownHangoutIds: [],
        recentReactions: [],
        reactionSeq: 0,
      });
    } finally {
      server.stop(true);
    }
  });

  it("handles validation errors, unauthenticated stores, and localized Tokuly RPC errors cleanly", async () => {
    const emptyStore = createMemoryStore();
    const unauthList = await spacesHandlers.spacesLoadList(
      ["discover", "", false, false, 1],
      emptyStore,
    );
    assertJsonSafeFlatValue(unauthList);
    expect(unauthList.error).toContain("ログイン");

    const emptyDetail = await spacesHandlers.spacesLoadDetail(["", false, 1], emptyStore);
    expect(emptyDetail.found).toBe(false);
    expect(emptyDetail.error.length).toBeGreaterThan(0);

    const badTitle = await spacesHandlers.spacesCreate(
      ["space", "   ", "", "ja", "friends", 0, 1700000000000, "", true, false],
      emptyStore,
    );
    expect(badTitle.ok).toBe(false);

    const authedStoreOffline = createAuthedStore("http://127.0.0.1:9");
    const longHangout = await spacesHandlers.spacesCreate(
      ["hangout", "あ".repeat(41), "", "ja", "friends", 0, 1700000000000, "", true, false],
      authedStoreOffline,
    );
    expect(longHangout.ok).toBe(false);

    const tooManyTags = await spacesHandlers.spacesCreate(
      ["space", "タイトル", "a b c d e f", "ja", "friends", 0, 1700000000000, "", true, false],
      authedStoreOffline,
    );
    expect(tooManyTags.ok).toBe(false);

    const badPinUrl = await spacesHandlers.spacesSetPin(
      ["sp_1", "メモ", "javascript:alert(1)"],
      authedStoreOffline,
    );
    expect(badPinUrl.ok).toBe(false);

    const emptyEmoji = await spacesHandlers.spacesSendReaction(
      ["sp_1", "   ", 1700000000000],
      authedStoreOffline,
    );
    expect(emptyEmoji.ok).toBe(false);

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.spaces.v1.SpaceService/CreateSpace") {
          return new Response(
            JSON.stringify({ code: "failed_precondition", message: "ALREADY_HOSTING" }),
            {
              status: 400,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "ALREADY_HOSTING",
              },
            },
          );
        }
        if (url.pathname === "/tokuly.spaces.v1.SpaceService/InviteToStage") {
          return new Response(
            JSON.stringify({ code: "resource_exhausted", message: "STAGE_FULL" }),
            {
              status: 409,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "STAGE_FULL",
              },
            },
          );
        }
        return new Response(JSON.stringify({ code: "not_found", message: "SPACE_NOT_FOUND" }), {
          status: 404,
          headers: {
            "content-type": "application/json",
            "x-tokuly-error": "SPACE_NOT_FOUND",
          },
        });
      },
    });

    try {
      const store = createAuthedStore(`http://127.0.0.1:${server.port}`);

      const alreadyHosting = await spacesHandlers.spacesCreate(
        ["space", "新しい部屋", "", "ja", "friends", 0, 1700000000000, "", true, false],
        store,
      );
      expect(alreadyHosting.ok).toBe(false);
      expect(alreadyHosting.error).toBe("すでに別のスペースを開いています。先に終了してください。");

      const stageFull = await spacesHandlers.spacesStageControl(
        ["invite_stage", "sp_1", "u_bob"],
        store,
      );
      expect(stageFull.ok).toBe(false);
      expect(stageFull.error).toBe("ステージの席がいっぱいです。");

      const missing = await spacesHandlers.spacesLoadDetail(["missing_room", false, 1], store);
      expect(missing.found).toBe(false);
      expect(missing.error).toBe("この音声スペースは見つかりませんでした。");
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
      await expect(
        spacesHandlers.spacesLoadList(["discover", "", false, false, 1], store),
      ).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        spacesHandlers.spacesLoadDetail(["sp_1", false, 1], store),
      ).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        spacesHandlers.spacesCreate(
          ["space", "テスト", "", "ja", "friends", 0, 1700000000000, "", true, false],
          store,
        ),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(spacesHandlers.spacesJoin(["space", "sp_1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(spacesHandlers.spacesLeave(["space", "sp_1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(spacesHandlers.spacesSetHandRaised(["sp_1", true], store)).rejects.toMatchObject(
        {
          code: "bake",
        },
      );
      await expect(
        spacesHandlers.spacesRespondStageInvite(["sp_1", true], store),
      ).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        spacesHandlers.spacesStageControl(["mute", "sp_1", "u_alice"], store),
      ).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        spacesHandlers.spacesSendReaction(["sp_1", "👏", 1700000000000], store),
      ).rejects.toMatchObject({
        code: "bake",
      });
      await expect(spacesHandlers.spacesSetPin(["sp_1", "メモ", ""], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        spacesHandlers.spacesManageRoom(["end", "space", "sp_1"], store),
      ).rejects.toMatchObject({
        code: "bake",
      });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
