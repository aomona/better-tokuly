import { create } from "@bufbuild/protobuf";
import { QueryClient, type QueryKey, QueryObserver } from "@tanstack/query-core";
import { common, community, geo } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { forgetBlockedUserCommunity } from "./community/forget";
import { communityKeys } from "./community/keys";
import { forgetUserFootprints } from "./footprints/forget";
import { footprintKeys } from "./footprints/keys";
import { journal } from "./query";
import { forgetUserQuest } from "./quest/forget";
import { questKeys } from "./quest/keys";
import { forgetUserSchool } from "./school/forget";
import { schoolKeys } from "./school/keys";
import { forgetBlockedUserSpaces, forgetUserSpaces } from "./spaces/forget";
import { spacesKeys } from "./spaces/keys";

const user = (id: string) => create(common.UserSummarySchema, { id });
const row = (id: string) => ({ user: user(id) });
const pages = <T>(field: string, items: T[]) => ({
  pages: [{ [field]: items, nextCursor: "" }],
  pageParams: [""],
});

/** The user IDs in what `key` holds, wherever the list sits (`pick`). */
function idsAt(
  queryClient: QueryClient,
  key: QueryKey,
  pick: (data: never) => { user?: { id: string } }[],
) {
  const data = queryClient.getQueryData(key);
  return data === undefined ? undefined : pick(data as never).map((each) => each.user?.id);
}

/** Keeps `key` on screen with a read in flight that the test answers; returns the answers. */
function onScreen(queryClient: QueryClient, key: QueryKey) {
  const answers: ((value: unknown) => void)[] = [];
  const stop = new QueryObserver(queryClient, {
    queryKey: key,
    queryFn: () => new Promise((resolve) => answers.push(resolve)),
    persister: journal,
    staleTime: 0,
  }).subscribe(() => {});
  return { answers, stop };
}

describe("a person leaves the lists on screen at once", () => {
  it("studying friends and the ranking, when a friendship ends", async () => {
    const queryClient = new QueryClient();
    const ranking = schoolKeys.ranking();
    queryClient.setQueryData(schoolKeys.studying, [row("ex"), row("ren")]);
    queryClient.setQueryData(ranking, { joined: true, entries: [row("ex"), row("ren")] });
    const studying = onScreen(queryClient, schoolKeys.studying);
    const board = onScreen(queryClient, ranking);

    const forgotten = forgetUserSchool(queryClient, "ex");
    expect(
      idsAt(queryClient, schoolKeys.studying, (data: { user: common.UserSummary }[]) => data),
    ).toEqual(["ren"]);
    expect(idsAt(queryClient, ranking, (data: { entries: [] }) => data.entries)).toEqual(["ren"]);
    for (const read of [studying, board]) {
      read.answers[1]?.(read === studying ? [row("ren")] : { joined: true, entries: [row("ren")] });
      read.stop();
    }
    await forgotten;
  });

  it("friends in rooms when a friendship ends, the people inside a room only on the viewer's block", async () => {
    const queryClient = new QueryClient();
    const inside = spacesKeys.participants("s1", 0);
    queryClient.setQueryData(spacesKeys.friendsInRooms, [row("ex"), row("ren")]);
    queryClient.setQueryData(inside, pages("participants", [row("ex"), row("ren")]));
    const participants = (data: { pages: { participants: [] }[] }) =>
      data.pages[0]?.participants ?? [];

    onScreen(queryClient, spacesKeys.friendsInRooms);
    onScreen(queryClient, inside);
    void forgetUserSpaces(queryClient, "ex");
    expect(idsAt(queryClient, spacesKeys.friendsInRooms, (data: []) => data)).toEqual(["ren"]);
    expect(idsAt(queryClient, inside, participants)).toEqual(["ex", "ren"]);

    void forgetBlockedUserSpaces(queryClient, "ex");
    expect(idsAt(queryClient, inside, participants)).toEqual(["ren"]);
    queryClient.clear();
  });

  it("the friends' leaderboards of quest and footprints, but not the global one", async () => {
    const queryClient = new QueryClient();
    const xp = questKeys.leaderboard("xp", 1);
    const friends = footprintKeys.leaderboard("world", geo.LeaderboardScope.FRIENDS);
    const global = footprintKeys.leaderboard("world", geo.LeaderboardScope.GLOBAL);
    for (const key of [xp, friends, global]) {
      queryClient.setQueryData(key, { entries: [row("ex"), row("ren")] });
      onScreen(queryClient, key);
    }
    void forgetUserQuest(queryClient, "ex");
    void forgetUserFootprints(queryClient, "ex");
    const entries = (data: { entries: [] }) => data.entries;
    expect(idsAt(queryClient, xp, entries)).toEqual(["ren"]);
    expect(idsAt(queryClient, friends, entries)).toEqual(["ren"]);
    // Strangers rank there too: the read again settles it.
    expect(idsAt(queryClient, global, entries)).toEqual(["ex", "ren"]);
    queryClient.clear();
  });
});

/**
 * The lists above are taken out of at once; like every friends-only query (`forget.test.ts`, which
 * holds placeholder data these updates cannot read), they are still dropped off screen, and a read
 * of them begun before the unfriend does not count.
 */
describe("the lists a person leaves at once are still forgotten", () => {
  type Forget = (queryClient: QueryClient, userId: string) => Promise<void>;
  const board = (ids: string[]) => ({ joined: true, entries: ids.map(row) });
  const LISTS: [string, Forget, QueryKey, (ids: string[]) => unknown][] = [
    ["studying friends", forgetUserSchool, schoolKeys.studying, (ids) => ids.map(row)],
    ["the study ranking", forgetUserSchool, schoolKeys.ranking(), board],
    ["friends in rooms", forgetUserSpaces, spacesKeys.friendsInRooms, (ids) => ids.map(row)],
    ["a quest leaderboard", forgetUserQuest, questKeys.leaderboard("xp", 1), board],
    [
      "the friends' footprint leaderboard",
      forgetUserFootprints,
      footprintKeys.leaderboard("world", geo.LeaderboardScope.FRIENDS),
      board,
    ],
  ];

  it.each(LISTS)("%s: off screen, it is not kept", async (_name, forget, key, held) => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(key, held(["ex", "ren"]));
    await forget(queryClient, "ex");
    expect(queryClient.getQueryData(key)).toBeUndefined();
  });

  it.each(LISTS)(
    "%s: on screen, a read begun before does not bring them back",
    async (_name, forget, key, held) => {
      const queryClient = new QueryClient();
      queryClient.setQueryData(key, held(["ex", "ren"]));
      const read = onScreen(queryClient, key);
      expect(read.answers).toHaveLength(1);
      const forgotten = forget(queryClient, "ex");
      read.answers[0]?.(held(["ex", "ren"]));
      read.answers[1]?.(held(["ren"]));
      await forgotten;
      expect(queryClient.getQueryData(key)).toEqual(held(["ren"]));
      read.stop();
    },
  );
});

describe("the viewer's block in communities", () => {
  const thread = (id: string, author: string) =>
    create(community.ThreadSchema, { id, communityId: "c1", author: user(author) });
  const reply = (id: string, author: string) =>
    create(community.ReplySchema, { id, threadId: "t2", author: user(author) });
  const ids = (
    data: { pages: { items: { id: string }[]; pinned?: { id: string }[] }[] } | undefined,
  ) =>
    data?.pages.flatMap((page) => [...(page.pinned ?? []), ...page.items].map((each) => each.id));

  it("takes their threads and replies out at once, and a read begun before the block does not bring them back", async () => {
    const queryClient = new QueryClient();
    const list = communityKeys.threads("c1", { channelId: "", sort: 0, window: 0, tag: "" });
    const replies = communityKeys.replies("t2", false);
    const theirs = communityKeys.thread("t1");
    queryClient.setQueryData(list, {
      pages: [{ pinned: [thread("t1", "ex")], items: [thread("t2", "ren")], nextCursor: "" }],
      pageParams: [""],
    });
    queryClient.setQueryData(replies, pages("items", [reply("r1", "ex"), reply("r2", "ren")]));
    queryClient.setQueryData(theirs, thread("t1", "ex"));
    const reads = [list, replies, theirs].map((key) => onScreen(queryClient, key));

    const forgotten = forgetBlockedUserCommunity(queryClient, "ex");
    expect(ids(queryClient.getQueryData(list))).toEqual(["t2"]);
    expect(ids(queryClient.getQueryData(replies))).toEqual(["r2"]);
    expect(queryClient.getQueryData(theirs)).toBeNull();

    // The reads begun before the block answer with what they made then; the ones after, without them.
    const [listRead, replyRead, threadRead] = reads;
    listRead?.answers[0]?.({
      pages: [{ pinned: [thread("t1", "ex")], items: [thread("t2", "ren")], nextCursor: "" }],
      pageParams: [""],
    });
    replyRead?.answers[0]?.(pages("items", [reply("r1", "ex"), reply("r2", "ren")]));
    threadRead?.answers[0]?.(thread("t1", "ex"));
    listRead?.answers[1]?.({
      pages: [{ pinned: [], items: [thread("t2", "ren")], nextCursor: "" }],
      pageParams: [""],
    });
    replyRead?.answers[1]?.(pages("items", [reply("r2", "ren")]));
    threadRead?.answers[1]?.(null);
    await forgotten;
    expect(ids(queryClient.getQueryData(list))).toEqual(["t2"]);
    expect(ids(queryClient.getQueryData(replies))).toEqual(["r2"]);
    expect(queryClient.getQueryData(theirs)).toBeNull();
    for (const read of reads) read.stop();
  });

  it("drops what is off screen", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(communityKeys.ofUser("ex"), []);
    queryClient.setQueryData(communityKeys.thread("t1"), thread("t1", "ex"));
    await forgetBlockedUserCommunity(queryClient, "ex");
    expect(queryClient.getQueryData(communityKeys.ofUser("ex"))).toBeUndefined();
    expect(queryClient.getQueryData(communityKeys.thread("t1"))).toBeUndefined();
  });
});
