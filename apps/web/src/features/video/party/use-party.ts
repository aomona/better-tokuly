import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorReason, type Timestamp, toMillis, video } from "@tokuly/api";
import { journal, pushAfter, pushTo, reread } from "@tokuly/core/query";
import { useEffect, useRef } from "react";
import { API_PATH, api } from "#/lib/api";
import { realtime } from "#/lib/realtime";
import { partyClient } from "../api";
import type { SharedPlayback } from "./sync";

const { PartyLeaveReason, PartyRole } = video;

/** Someone came or went: a line in the chat that is not a message. */
export interface PartyNotice {
  id: string;
  kind: "joined" | "left" | "removed";
  name: string;
  atMs: number;
}

/** Why the viewer is no longer in the room. */
export type PartyExit =
  | { kind: "ended"; reason: video.PartyEndReason }
  | { kind: "removed" }
  | { kind: "timedOut" }
  | { kind: "left" };

export interface PartyRoomState {
  party: video.Party;
  self: video.PartyMember;
  /** Everyone present, host first. */
  members: video.PartyMember[];
  messages: video.PartyMessage[];
  notices: PartyNotice[];
  /** The party's playback as last set, with the sequence number it carried. */
  playback: SharedPlayback & { sequence: bigint; changedByMemberId: string };
  /** Server clock minus this device's clock, in milliseconds. */
  clockOffsetMs: number;
  exit?: PartyExit;
}

function shared(playback: video.PartyPlayback | undefined): PartyRoomState["playback"] {
  return {
    playing: playback?.playing ?? false,
    positionSeconds: playback?.positionSeconds ?? 0,
    rate: playback?.rate || 1,
    updatedAtMs: toMillis(playback?.updatedAt),
    sequence: playback?.sequence ?? 0n,
    changedByMemberId: playback?.changedByMemberId ?? "",
  };
}

function offsetFrom(serverTime: Timestamp | undefined, fallback: number): number {
  return serverTime ? toMillis(serverTime) - Date.now() : fallback;
}

/** Host first, then co-hosts, then by arrival: the order the member list is shown in. */
function ordered(members: video.PartyMember[]): video.PartyMember[] {
  const rank = (member: video.PartyMember) =>
    member.role === PartyRole.HOST ? 0 : member.role === PartyRole.COHOST ? 1 : 2;
  return [...members].sort(
    (a, b) => rank(a) - rank(b) || toMillis(a.joinedAt) - toMillis(b.joinedAt),
  );
}

/** The room as a read of the party gives it, over what was held (`previous`) when it landed. */
export function fromSession(
  session: video.PartySession,
  previous?: PartyRoomState,
): PartyRoomState {
  const party = session.party as video.Party;
  const playback = shared(party.playback);
  return {
    party,
    self: session.self as video.PartyMember,
    members: ordered(session.members),
    messages: session.recentMessages,
    notices: previous?.notices ?? [],
    // The playback with the higher sequence: one the heartbeat brought while this was read is newer.
    playback:
      previous && previous.playback.sequence > playback.sequence ? previous.playback : playback,
    clockOffsetMs: offsetFrom(session.serverTime, previous?.clockOffsetMs ?? 0),
    exit: party.endedAt
      ? { kind: "ended", reason: video.PartyEndReason.UNSPECIFIED }
      : previous?.exit,
  };
}

/** The room as this page holds it, in the query cache so that pushes and reads share it. */
const roomKey = (partyId: string) => ["video", "party-room", partyId] as const;

const HEARTBEAT_MS = 20_000;
/** A long party's chat keeps its latest entries only; what scrolled away hours ago is let go. */
export const CHAT_LIMIT = 200;

function latest<T>(entries: T[]): T[] {
  return entries.length > CHAT_LIMIT ? entries.slice(-CHAT_LIMIT) : entries;
}

/**
 * A seat in a watch party, kept alive and current: the party's realtime
 * topic delivers playback changes, arrivals, departures, messages and the
 * end; a heartbeat every 20 seconds holds the seat and re-reads the
 * playback in case a push was lost.
 */
export function usePartyRoom(initial: video.PartySession, guestToken: string) {
  const queryClient = useQueryClient();
  const partyId = initial.party?.id ?? "";
  const key = roomKey(partyId);
  // Every change goes through the journal: a read of the party in flight (`reload`) does not undo it.
  const setState = (update: (current: PartyRoomState) => PartyRoomState) =>
    pushTo<PartyRoomState>(queryClient, key, update);
  /** An answer that is not the party's own read and changes it (`pushAfter`); failures are the caller's. */
  const setFromAnswer = (
    read: () => Promise<((current: PartyRoomState) => PartyRoomState) | undefined>,
  ) => pushAfter<PartyRoomState>(queryClient, key, read);
  const { data: state } = useQuery({
    queryKey: key,
    // What was pushed while the party was read may be newer than the answer: it is applied again.
    queryFn: async ({ signal }): Promise<PartyRoomState> => {
      const held = () => queryClient.getQueryData<PartyRoomState>(key) ?? fromSession(initial);
      try {
        const { session } = await partyClient().getParty({ partyId, guestToken }, { signal });
        return session?.party && session.self ? fromSession(session, held()) : held();
      } catch (error) {
        const reason = errorReason(error);
        if (reason === "NOT_A_PARTY_MEMBER")
          setState((current) => ({ ...current, exit: current.exit ?? { kind: "timedOut" } }));
        else if (reason === "PARTY_NOT_FOUND")
          setState((current) => ({
            ...current,
            exit: current.exit ?? { kind: "ended", reason: video.PartyEndReason.UNSPECIFIED },
          }));
        throw error;
      }
    },
    persister: journal,
    initialData: () => fromSession(initial),
    // Read when asked (`reload`) and kept current by pushes and the heartbeat.
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
    retry: false,
    structuralSharing: false,
  });
  const selfId = state.self.id;
  const topic = initial.realtimeTopic;
  const gone = state.exit !== undefined;
  // The latest state for callbacks that outlive a render.
  const latestState = useRef(state);
  useEffect(() => {
    latestState.current = state;
  });

  /** The playback an answer carried, and the clock offset measured when it arrived. */
  const withPlayback = (playback: video.PartyPlayback | undefined, serverTime?: Timestamp) => {
    const next = shared(playback);
    const measured = serverTime ? offsetFrom(serverTime, 0) : undefined;
    return (current: PartyRoomState): PartyRoomState => ({
      ...current,
      clockOffsetMs: measured ?? current.clockOffsetMs,
      // Older states (a push overtaken by a response, or the other way round) are ignored.
      playback: playback && next.sequence > current.playback.sequence ? next : current.playback,
    });
  };

  const reload = () => reread(queryClient, [key]);
  const reloadRef = useRef(reload);
  useEffect(() => {
    reloadRef.current = reload;
  });

  useEffect(() => {
    if (gone) return;
    const client = realtime();
    // Every pushed change is kept while the party is being read, and applied to the answer again.
    const push = (update: (current: PartyRoomState) => PartyRoomState) =>
      pushTo<PartyRoomState>(queryClient, roomKey(partyId), update);
    const offFrame = client.onFrame((frame) => {
      if (frame.body.case !== "video" || frame.topic !== topic) return;
      const event = frame.body.value.event;
      switch (event.case) {
        case "partyPlayback":
          push((current) => {
            const next = shared(event.value);
            return next.sequence > current.playback.sequence
              ? { ...current, playback: next }
              : current;
          });
          break;
        case "partyMemberJoined": {
          const member = event.value;
          // Stamped here, so that the update gives the same notice when it is applied again.
          const noticeId = `joined:${member.id}:${Date.now()}`;
          const atMs = Date.now();
          push((current) => {
            const known =
              current.members.some((existing) => existing.id === member.id) ||
              current.notices.some((notice) => notice.id === noticeId);
            const members = ordered([
              ...current.members.filter((existing) => existing.id !== member.id),
              member,
            ]);
            return {
              ...current,
              members,
              party: { ...current.party, memberCount: members.length },
              notices: known
                ? current.notices
                : latest([
                    ...current.notices,
                    {
                      id: noticeId,
                      kind: "joined" as const,
                      name: member.name,
                      atMs: atMs + current.clockOffsetMs,
                    },
                  ]),
            };
          });
          break;
        }
        case "partyMemberLeft": {
          const { memberId, reason, memberCount } = event.value;
          const noticeId = `left:${memberId}:${Date.now()}`;
          const atMs = Date.now();
          push((current) => {
            if (memberId === current.self.id) {
              const exit: PartyExit =
                reason === PartyLeaveReason.REMOVED
                  ? { kind: "removed" }
                  : reason === PartyLeaveReason.TIMED_OUT
                    ? { kind: "timedOut" }
                    : { kind: "left" };
              return { ...current, exit: current.exit ?? exit };
            }
            const leaver = current.notices.some((notice) => notice.id === noticeId)
              ? undefined
              : current.members.find((member) => member.id === memberId);
            return {
              ...current,
              members: current.members.filter((member) => member.id !== memberId),
              party: { ...current.party, memberCount },
              notices: leaver
                ? latest([
                    ...current.notices,
                    {
                      id: noticeId,
                      kind:
                        reason === PartyLeaveReason.REMOVED
                          ? ("removed" as const)
                          : ("left" as const),
                      name: leaver.name,
                      atMs: atMs + current.clockOffsetMs,
                    },
                  ])
                : current.notices,
            };
          });
          break;
        }
        case "partyMemberUpdated": {
          const member = event.value;
          push((current) => ({
            ...current,
            self: member.id === current.self.id ? member : current.self,
            members: ordered(
              current.members.map((existing) => (existing.id === member.id ? member : existing)),
            ),
          }));
          break;
        }
        case "partyMessage": {
          const message = event.value;
          push((current) =>
            current.messages.some((existing) => existing.id === message.id)
              ? current
              : { ...current, messages: latest([...current.messages, message]) },
          );
          break;
        }
        case "partyUpdated":
          // The push leaves the video card out for friends-only videos: read the party as this member sees it.
          push((current) => ({
            ...current,
            party: { ...current.party, allowGuests: event.value.allowGuests },
          }));
          void reloadRef.current();
          break;
        case "partyEnded":
          push((current) => ({
            ...current,
            exit: { kind: "ended", reason: event.value.reason },
          }));
          break;
        default:
          break;
      }
    });
    const { release } = client.subscribe(topic, {
      // In effect (first, or back after a gap): whatever was pushed before that, including
      // while the party was first being read, is read in one go.
      onSubscribed: () => void reloadRef.current(),
      // The seat went (removed, timed out) or the party ended without this page hearing why.
      onRevoked: (reason) =>
        setState((current) => ({
          ...current,
          exit:
            current.exit ??
            (reason === "TOPIC_CLOSED"
              ? { kind: "ended", reason: video.PartyEndReason.UNSPECIFIED }
              : { kind: "removed" }),
        })),
    });
    client.start();
    return () => {
      offFrame();
      release();
    };
  }, [topic, gone, partyId, queryClient]);

  useEffect(() => {
    if (gone) return;
    const beat = () =>
      setFromAnswer(async () => {
        const response = await partyClient().heartbeatParty({ partyId, guestToken });
        const { memberCount } = response;
        const update = withPlayback(response.playback, response.serverTime);
        return (current) => ({ ...update(current), party: { ...current.party, memberCount } });
      }).catch((error) => {
        const reason = errorReason(error);
        if (reason === "NOT_A_PARTY_MEMBER")
          setState((current) => ({ ...current, exit: current.exit ?? { kind: "timedOut" } }));
        else if (reason === "PARTY_NOT_FOUND")
          setState((current) => ({
            ...current,
            exit: current.exit ?? { kind: "ended", reason: video.PartyEndReason.UNSPECIFIED },
          }));
      });
    const timer = setInterval(() => void beat(), HEARTBEAT_MS);
    return () => clearInterval(timer);
  }, [partyId, guestToken, gone]);

  // Going elsewhere gives the seat up at once, so the others do not watch a ghost for a minute.
  // Inside the app that is an ordinary call; a page that is closing sends one that outlives it.
  const departure = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    // (Development mounts every effect twice: a departure scheduled by the first pass is called off.)
    clearTimeout(departure.current);
    const present = () => !latestState.current.exit;
    const onPageHide = () => {
      if (!present()) return;
      const token = api().session.peekAccessToken();
      void fetch(`${API_PATH}/tokuly.video.v1.WatchPartyService/LeaveParty`, {
        method: "POST",
        keepalive: true,
        credentials: "include",
        headers: {
          "content-type": "application/json",
          "x-tokuly-client": "web",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ partyId, guestToken }),
      }).catch(() => {});
    };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      departure.current = setTimeout(() => {
        if (present())
          void partyClient()
            .leaveParty({ partyId, guestToken })
            .catch(() => {});
      }, 0);
    };
  }, [partyId, guestToken]);

  return {
    state,
    latest: latestState,
    selfId,
    /** Reads the party again (after changing its video, a role, or the guest setting). */
    reload,
    /** Sets the party's playback; host and co-hosts only. */
    async setPlayback(next: { playing: boolean; positionSeconds: number; rate?: number }) {
      await setFromAnswer(async () => {
        const response = await partyClient().setPartyPlayback({
          partyId,
          playing: next.playing,
          positionSeconds: next.positionSeconds,
          rate: next.rate ?? 0,
        });
        return withPlayback(response.playback, response.serverTime);
      });
    },
    async sendMessage(message: { text?: string; stampId?: string }) {
      await setFromAnswer(async () => {
        const response = await partyClient().sendPartyMessage({
          partyId,
          guestToken,
          text: message.text ?? "",
          stampId: message.stampId ?? "",
        });
        const sent = response.message;
        if (!sent) return undefined;
        return (current) =>
          current.messages.some((existing) => existing.id === sent.id)
            ? current
            : { ...current, messages: latest([...current.messages, sent]) };
      });
    },
    async leave() {
      setState((current) => ({ ...current, exit: current.exit ?? { kind: "left" } }));
      await partyClient()
        .leaveParty({ partyId, guestToken })
        .catch(() => {});
    },
  };
}

export type PartyRoom = ReturnType<typeof usePartyRoom>;
