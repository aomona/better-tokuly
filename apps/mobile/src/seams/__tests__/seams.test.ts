import { targetOf } from "#/features/notifications/target";
import { SERVER_URL } from "#/lib/config";
import { HUB_ENTRIES, waitingInHub } from "../hub";
import { screenFor } from "../links";
import { SCREENS } from "../screens";
import { SETTINGS_CARDS, SETTINGS_ROWS } from "../settings";
import { TABS } from "../tabs";

// The rows only name the router; no navigation is mounted here.
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));

/** What the features plug in today: moving them onto the seams changed nothing a person sees. */
describe("the features on the seams", () => {
  it("the tabs, in the bar's order, with their counters", () => {
    expect(TABS.map((tab) => [tab.name, tab.badge, tab.noHeader ?? false])).toEqual([
      ["map", undefined, true],
      ["chats", "chat", false],
      ["notes", undefined, false],
      ["shorts", undefined, true],
      ["inbox", "notifications", false],
      ["me", "hub", false],
    ]);
    // A seventh area goes to the hub, or takes the place of one that moves there.
    expect(TABS.length).toBeLessThanOrEqual(6);
    expect(TABS.map((tab) => tab.title())).toEqual([
      "マップ",
      "チャット",
      "ノート",
      "みる",
      "お知らせ",
      "じぶん",
    ]);
  });

  it("the hub and the settings", () => {
    expect(HUB_ENTRIES.map((entry) => [entry.id, entry.href])).toEqual([
      ["friends", "/friends"],
      ["moments", "/moments"],
      ["search", "/search"],
      ["video", "/watch"],
      ["community", "/communities"],
      ["plans", "/plans"],
      ["news", "/news"],
      ["quest", "/quest"],
      ["wallet", "/wallet"],
      ["live", "/live"],
      ["spaces", "/spaces"],
      ["ask", "/ask"],
      ["school", "/school"],
      ["places", "/places"],
      ["footprints", "/footprints"],
      ["history", "/history"],
      ["stamps", "/stamps"],
      ["emoji", "/emoji"],
      ["more", "/more"],
      ["settings", "/settings"],
    ]);
    // What waits behind an entry (a friend request) still shows on the bar, on the hub's tab.
    expect(waitingInHub({ friends: 2, chat: 5 })).toBe(2);
    expect(SETTINGS_ROWS.map((row) => row.id)).toEqual([
      "profile",
      "account",
      "privacy",
      "federation",
      "notifications",
      "security",
      "import",
      "accounts",
      "server",
      "web",
      "licenses",
    ]);
    expect(SETTINGS_CARDS.map((card) => card.id)).toEqual([]);
  });

  it("the screens pushed over the tabs, each named once", () => {
    const names = SCREENS.map((screen) => screen.name).sort();
    expect(names).toEqual([
      "accounts",
      "add-account",
      "add-friend",
      "ask/answer/[id]",
      "ask/flames",
      "ask/inbox",
      "ask/index",
      "ask/new-prompt",
      "ask/p/[id]",
      "ask/polls",
      "ask/prompts",
      "ask/q/[id]",
      "ask/sent",
      "ask/u/[handle]",
      "c/[handle]",
      "chat/[id]",
      "chat/calls",
      "communities",
      "create-account",
      "debug-ring",
      "emoji/[name]",
      "emoji/index",
      "fediverse/[address]",
      "footprints",
      "friends",
      "g/[handle]/e/[id]",
      "g/[handle]/events",
      "g/[handle]/index",
      "g/[handle]/members",
      "g/[handle]/new",
      "g/[handle]/new-event",
      "g/[handle]/t/[id]",
      "g/join/[code]",
      "history/[date]",
      "history/delete",
      "history/index",
      "invite/[code]",
      "licenses",
      "live/[id]",
      "live/index",
      "live/studio/[id]",
      "live/studio/new",
      "miniapps/[id]",
      "moments/calendar",
      "moments/friends/[momentId]",
      "moments/friends/index",
      "moments/index",
      "moments/recap",
      "more",
      "new-chat",
      "new-community",
      "news/[id]",
      "news/index",
      "news/interests",
      "news/sources",
      "notes/[id]",
      "notes/antenna/[id]",
      "notes/channels/[id]",
      "notes/channels/index",
      "notes/clips/[id]",
      "notes/clips/index",
      "notes/compose",
      "notes/drafts",
      "notes/lists/[id]",
      "notes/lists/index",
      "notes/new-channel",
      "notes/tag/[tag]",
      "notes/user/[id]",
      "places/[id]/check-in",
      "places/[id]/edit",
      "places/[id]/index",
      "places/check-in",
      "places/index",
      "places/new",
      "plans/[id]/checklist",
      "plans/[id]/comments",
      "plans/[id]/edit",
      "plans/[id]/index",
      "plans/[id]/split",
      "plans/anniversaries/[id]",
      "plans/calendar",
      "plans/countdowns/[id]",
      "plans/index",
      "plans/new",
      "plans/polls/[id]",
      "plans/polls/new",
      "playlist/[id]",
      "quest/badges/[key]",
      "quest/badges/index",
      "quest/index",
      "quest/ranking",
      "quest/streaks",
      "school/assignments",
      "school/friend",
      "school/friends",
      "school/index",
      "school/new-assignment",
      "school/new-room",
      "school/room",
      "school/rooms",
      "school/study",
      "school/subject",
      "school/term",
      "school/timetable",
      "search",
      "settings/account",
      "settings/blocked",
      "settings/federation",
      "settings/import",
      "settings/index",
      "settings/muted-users",
      "settings/notifications",
      "settings/privacy",
      "settings/profile",
      "settings/security",
      "settings/server",
      "settings/totp",
      "shorts/mine",
      "shorts/new",
      "shorts/saved",
      "shorts/shared/[id]",
      "shorts/sound/[id]",
      "shorts/tag/[tag]",
      "shorts/watch",
      "spaces/[id]",
      "spaces/hangouts/[id]",
      "spaces/index",
      "stamps/[packId]",
      "stamps/index",
      "stamps/library",
      "stories/[userId]",
      "stories/new",
      "studio/index",
      "studio/upload",
      "u/[handle]",
      "wallet/buy",
      "wallet/history",
      "wallet/index",
      "wallet/limit",
      "wallet/purchases/[purchaseId]",
      "wallet/purchases/index",
      "watch/[videoId]",
      "watch/channels",
      "watch/history",
      "watch/index",
      "watch/library",
      "web",
    ]);
    expect(SCREENS.find((screen) => screen.name === "new-chat")?.options()).toEqual({
      title: "新しいチャット",
      presentation: "modal",
    });
  });

  it("the server's paths that have a screen here", () => {
    expect(screenFor("/chat/c1")).toBe("/chat/c1");
    const app = "0193b7a2-1c2d-7e3f-8a9b-0c1d2e3f4a5b";
    expect(screenFor(`/miniapps/${app}?p=%2F%3Ftotal%3D3600`)).toBe(
      `/miniapps/${app}?p=%2F%3Ftotal%3D3600`,
    );
    expect(screenFor("/u/alice")).toBe("/u/alice");
    expect(screenFor("/invite/abc")).toBe("/invite/abc");
    expect(screenFor("/friends/requests")).toBe("/friends");
    expect(screenFor("/map")).toBe("/map");
    expect(screenFor("/notifications")).toBe("/inbox");
    expect(screenFor("/notes/n1")).toBe("/notes/n1");
    expect(screenFor("/notes/tags/ramen")).toBe("/notes/tag/ramen");
    expect(screenFor("/shorts/s567?via=notification")).toBe("/shorts/shared/s567?via=notification");
    expect(screenFor("/shorts/new")).toBeNull();
    expect(screenFor("/shorts/studio")).toBeNull();
    expect(screenFor("/live")).toBe("/live");
    expect(screenFor("/live/abc123")).toBe("/live/abc123");
    expect(screenFor("/live/gifts")).toBe(`/web?path=${encodeURIComponent("/live/gifts")}`);
    expect(screenFor("/live/clips/new")).toBe(`/web?path=${encodeURIComponent("/live/clips/new")}`);
    expect(screenFor("/plans")).toBe("/plans");
    expect(screenFor("/plans/p1")).toBe("/plans/p1");
    expect(screenFor("/plans/free")).toBe(`/web?path=${encodeURIComponent("/plans/free")}`);
    expect(screenFor("/plans/calendar")).toBe("/plans/calendar");
    expect(screenFor("/plans/polls/abc")).toBe("/plans/polls/abc");
    expect(screenFor("/plans/polls/new")).toBe("/plans/polls/new");
    expect(screenFor("/plans/countdowns/c1")).toBe("/plans/countdowns/c1");
    expect(screenFor("/plans/anniversaries/a1")).toBe("/plans/anniversaries/a1");
    expect(screenFor("/plans/countdowns")).toBe(
      `/web?path=${encodeURIComponent("/plans/countdowns")}`,
    );
    expect(screenFor("/quest")).toBe("/quest");
    expect(screenFor("/quest/badges/chatter_gold")).toBe("/quest/badges/chatter_gold");
    expect(screenFor("/quest/streaks")).toBe(`/web?path=${encodeURIComponent("/quest/streaks")}`);
    expect(screenFor("/settings/privacy")).toBe("/settings/privacy");
    expect(screenFor("/notifications/settings")).toBe("/settings/notifications");
    expect(screenFor("/settings/data")).toBe(`/web?path=${encodeURIComponent("/settings/data")}`);
    expect(screenFor("/wallet")).toBe("/wallet");
    expect(screenFor("/wallet/history")).toBe("/wallet/history");
    expect(screenFor("/wallet/buy")).toBe("/wallet/buy");
    expect(screenFor("/wallet/purchases/p1?proof=x")).toBe("/wallet/purchases/p1?proof=x");
    expect(screenFor("/wallet/payouts/p1")).toBe(
      `/web?path=${encodeURIComponent("/wallet/payouts/p1")}`,
    );
    // What only the web has opens in the app's web view, signed in.
    expect(screenFor("/developers")).toBe(`/web?path=${encodeURIComponent("/developers")}`);
    expect(screenFor("/notes/channels")).toBe(`/web?path=${encodeURIComponent("/notes/channels")}`);
    // What no feature claims opens on the web.
    expect(screenFor("/login")).toBeNull();
    expect(targetOf("/chat/c1?m=5")).toEqual({ type: "screen", href: "/chat/c1?m=5" });
    expect(targetOf("/login")).toEqual({ type: "web", url: `${SERVER_URL}/login` });
  });

  it("keep the link's query and fragment", () => {
    expect(screenFor("/watch/abc123?t=90")).toBe("/watch/abc123?t=90");
    expect(screenFor("/notes/n1?comment=c9#c9")).toBe("/notes/n1?comment=c9#c9");
    expect(screenFor("/notifications?tab=mentions")).toBe("/inbox?tab=mentions");
    // The web view opens the whole link, its query and fragment included.
    expect(screenFor("/wallet/earnings?range=30d#top")).toBe(
      `/web?path=${encodeURIComponent("/wallet/earnings?range=30d#top")}`,
    );
    // A page a feature leaves to the web keeps them inside the page's own path, like any web-only one.
    expect(screenFor("/notes/channels?tab=mine#top")).toBe(
      `/web?path=${encodeURIComponent("/notes/channels?tab=mine#top")}`,
    );
    expect(screenFor("/live/gifts?month=2026-11")).toBe(
      `/web?path=${encodeURIComponent("/live/gifts?month=2026-11")}`,
    );
    // The page the web view opens is the link's, never one its query names.
    expect(screenFor("/live/clips/new?path=/settings")).toBe(
      `/web?path=${encodeURIComponent("/live/clips/new?path=/settings")}`,
    );
    expect(screenFor("/live/abc123?t=90")).toBe("/live/abc123?t=90");
    expect(screenFor("/login?next=/map")).toBeNull();
    expect(targetOf("/watch/abc123?t=90")).toEqual({ type: "screen", href: "/watch/abc123?t=90" });
  });
});
