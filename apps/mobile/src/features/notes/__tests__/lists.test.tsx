import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { common, create, notes } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { api } from "#/lib/api";
// The app sets its strings up at start; these screens alone load nothing that does.
import "#/lib/i18n";
import { testQueryClient } from "#/testing/query";
import { ListScreen } from "../lists/list-screen";
import { ListsScreen } from "../lists/lists-screen";
import { AddToListButton } from "../lists/profile-lists";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));
jest.mock("#/lib/realtime", () => ({
  realtime: () => ({ subscribe: () => ({ release: () => {} }), start: () => {} }),
}));
jest.mock("#/features/session/store", () => ({ useMe: () => ({ user: { id: "me" } }) }));
let mockActive = true;
jest.mock("#/features/session/account", () => ({
  currentAccount: () => ({ userId: "me" }),
  isActive: () => mockActive,
}));

const owner = { id: "me", handle: "me", displayName: "わたし" };
const friends = create(notes.NoteListSchema, {
  id: "l1",
  name: "推したち",
  description: "好きな人たち",
  public: true,
  memberCount: 2,
  followerCount: 5,
  isMember: true,
  owner,
});
const theirs = create(notes.NoteListSchema, {
  id: "l2",
  name: "部活のみんな",
  public: true,
  memberCount: 8,
  owner: { id: "u2", handle: "sora", displayName: "そら" },
});
const alice = { id: "u3", handle: "alice", displayName: "Alice" };
const bob = { id: "u4", handle: "bob", displayName: "Bob" };

/** One account's list service (and the user search); every write is listed. */
function listsOf(options: { lists?: notes.NoteList[]; list?: notes.NoteList } = {}) {
  const written: { name: string; request: unknown }[] = [];
  const lists = options.lists ?? [friends];
  const list = options.list ?? friends;
  const write = (name: string, answer: unknown) => async (request: unknown) => {
    written.push({ name, request });
    return answer;
  };
  const client = {
    service: () => ({
      listLists: async () => ({ lists }),
      listFollowedLists: async () => ({ lists: [theirs], page: { nextCursor: "" } }),
      listListsContainingMe: async () => ({ lists: [], page: { nextCursor: "" } }),
      getList: async () => ({ list }),
      getListTimeline: async () => ({ entries: [], page: { nextCursor: "" } }),
      listListMembers: async () => ({ members: [alice], page: { nextCursor: "" } }),
      searchUsers: async () => ({ results: [{ user: bob }] }),
      createList: write("create", {
        list: create(notes.NoteListSchema, { id: "l9", name: "新しい" }),
      }),
      addListMembers: write("add", { list: { ...friends, memberCount: 3 } }),
      removeListMembers: write("remove", { list: { ...friends, memberCount: 1 } }),
      followList: write("follow", { list: { ...theirs, following: true } }),
      unfollowList: write("unfollow", {}),
      deleteList: write("delete", {}),
      leaveList: write("leave", {}),
      recordNoteViews: async () => ({}),
    }),
  };
  jest.mocked(api).mockReturnValue(client as never);
  return written;
}

function show(children: ReactNode) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>{children}</QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => jest.spyOn(Alert, "alert").mockImplementation(() => {}));
afterEach(() => {
  mockActive = true;
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe("note lists", () => {
  it("lists the viewer's lists, the followed ones, and opens one", async () => {
    listsOf();
    await show(<ListsScreen />);
    await fireEvent.press(await screen.findByTestId("list-l1"));
    expect(router.push).toHaveBeenCalledWith("/notes/lists/l1");
    await fireEvent.press(screen.getByTestId("lists-tab-followed"));
    expect(await screen.findByText(/そらさんのリスト/)).toBeTruthy();
  });

  it("makes a list and opens it", async () => {
    const written = listsOf({ lists: [] });
    await show(<ListsScreen />);
    await fireEvent.press(await screen.findByTestId("lists-create"));
    await fireEvent.changeText(await screen.findByTestId("list-name"), "新しい");
    await fireEvent(screen.getByTestId("list-public"), "valueChange", true);
    await fireEvent.press(screen.getByTestId("list-save"));
    await waitFor(() =>
      expect(written).toEqual([
        { name: "create", request: { name: "新しい", description: "", public: true } },
      ]),
    );
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/notes/lists/l9"));
  });

  it("opens nothing for an account that took over while the list was made", async () => {
    const written = listsOf({ lists: [] });
    await show(<ListsScreen />);
    await fireEvent.press(await screen.findByTestId("lists-create"));
    await fireEvent.changeText(await screen.findByTestId("list-name"), "新しい");
    mockActive = false;
    await fireEvent.press(screen.getByTestId("list-save"));
    await waitFor(() => expect(written).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(router.push).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("takes someone off an own list and finds them gone", async () => {
    const written = listsOf();
    await show(<ListScreen listId="l1" />);
    expect(await screen.findByText("推したち")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("list-tab-members"));
    await fireEvent.press(await screen.findByTestId("list-member-alice-remove"));
    await waitFor(() =>
      expect(written).toEqual([{ name: "remove", request: { listId: "l1", userIds: ["u3"] } }]),
    );
  });

  it("finds a person by name and adds them to the list", async () => {
    const written = listsOf();
    await show(<ListScreen listId="l1" />);
    await fireEvent.press(await screen.findByTestId("list-tab-members"));
    await fireEvent.press(await screen.findByTestId("list-add-members"));
    await fireEvent.changeText(await screen.findByTestId("add-members-search"), "bob");
    await fireEvent.press(await screen.findByTestId("add-member-bob-add"));
    await waitFor(() =>
      expect(written).toEqual([{ name: "add", request: { listId: "l1", userIds: ["u4"] } }]),
    );
    expect(await screen.findByText("追加したよ")).toBeTruthy();
  });

  it("follows someone else's public list", async () => {
    const written = listsOf({ list: theirs });
    await show(<ListScreen listId="l2" />);
    await fireEvent.press(await screen.findByTestId("list-follow"));
    await waitFor(() => expect(written).toEqual([{ name: "follow", request: { listId: "l2" } }]));
    expect(await screen.findByText("フォロー中")).toBeTruthy();
  });

  it("puts a person from their profile on a list", async () => {
    const written = listsOf();
    const user = create(common.UserSummarySchema, alice);
    await show(<AddToListButton user={user} isSelf={false} />);
    await fireEvent.press(screen.getByTestId("profile-add-to-list"));
    await fireEvent.press(await screen.findByTestId("add-to-l1-add"));
    await waitFor(() =>
      expect(written).toEqual([{ name: "add", request: { listId: "l1", userIds: ["u3"] } }]),
    );
  });

  it("offers no list to put oneself on", async () => {
    listsOf();
    const user = create(common.UserSummarySchema, owner);
    await show(<AddToListButton user={user} isSelf />);
    expect(screen.queryByTestId("profile-add-to-list")).toBeNull();
  });
});
