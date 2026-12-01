import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { common, create, engagement, plans } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { PlanChecklistScreen } from "../checklist-screen";
import { PlanCommentsScreen } from "../comments-screen";
import { PlanScreen } from "../plan-screen";
import { PlanSplitScreen } from "../split-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  Stack: {
    Screen: ({ options }: { options?: { headerRight?: () => ReactNode } }) =>
      options?.headerRight?.() ?? null,
  },
}));
// The map is the device's.
jest.mock("@maplibre/maplibre-react-native", () => {
  const { View } = require("react-native");
  const Stub = ({ children }: { children?: ReactNode }) =>
    require("react").createElement(View, null, children);
  return { Map: Stub, Camera: () => null, Marker: Stub };
});

const ME = { id: "me", handle: "me", displayName: "わたし" };
const YUI = { id: "yui", handle: "yui", displayName: "ゆい" };

const SHEET = create(plans.ChecklistItemSchema, {
  id: "i1",
  planId: "p1",
  kind: plans.ChecklistKind.BRING,
  text: "レジャーシート",
  createdByUserId: "yui",
});

const PLAN = create(plans.PlanSchema, {
  id: "p1",
  title: "お花見",
  emoji: "🌸",
  status: plans.PlanStatus.ACTIVE,
  currency: "JPY",
  myRole: plans.PlanRole.GUEST,
  myRsvp: plans.Rsvp.GOING,
  counts: { going: 2 },
  participants: [
    { user: YUI, role: plans.PlanRole.HOST, rsvp: plans.Rsvp.GOING },
    { user: ME, role: plans.PlanRole.GUEST, rsvp: plans.Rsvp.GOING },
  ],
  checklist: [SHEET],
  expenseCount: 1,
  commentCount: 2,
});

const PICNIC = create(plans.ExpenseSchema, {
  id: "e1",
  planId: "p1",
  title: "お弁当",
  amount: 3000n,
  currency: "JPY",
  paidByUserId: "me",
  createdByUserId: "me",
  method: plans.SplitMethod.EQUAL,
  shares: [
    { userId: "yui", amount: 1500n },
    { userId: "me", amount: 1500n },
  ],
});

const SPLIT = create(plans.GetSplitResponseSchema, {
  splits: [
    {
      currency: "JPY",
      total: 3000n,
      balances: [
        { userId: "me", paid: 3000n, owed: 1500n, net: 1500n },
        { userId: "yui", paid: 0n, owed: 1500n, net: -1500n },
      ],
      transfers: [{ fromUserId: "yui", toUserId: "me", amount: 1500n }],
    },
  ],
});

const comment = (id: string, user: typeof ME, text: string, canDelete: boolean) =>
  create(engagement.CommentSchema, {
    id,
    subject: { type: common.SubjectType.PLAN, id: "p1" },
    author: { user },
    text,
    viewer: { isAuthor: canDelete, canDelete },
  });

function signIn(sessionId = "s1") {
  useSessionStore.setState({
    state: { status: "signedIn", sessionId, me: { user: ME, timeZone: "Asia/Tokyo" } },
  } as never);
}

/** The API of the account in use, and every write it was sent. */
function server() {
  const sent: { method: string; request: unknown }[] = [];
  const record =
    <R,>(method: string, answer: (request: never) => R) =>
    async (request: never) => {
      sent.push({ method, request });
      return answer(request);
    };
  const service: Record<string, (request: never) => Promise<unknown>> = {
    getPlan: async () => ({ plan: PLAN }),
    listExpenses: async () => ({ expenses: [PICNIC], page: { nextCursor: "" } }),
    getSplit: async () => SPLIT,
    listComments: async () => ({
      comments: [
        comment("c1", YUI, "たのしみ〜！", false),
        comment("c2", ME, "おにぎり持ってく", true),
      ],
      page: { nextCursor: "" },
      totalCount: 2n,
      commentsEnabled: true,
    }),
    addChecklistItem: record("addChecklistItem", (request: { text: string }) => ({
      item: create(plans.ChecklistItemSchema, {
        id: "i2",
        planId: "p1",
        kind: plans.ChecklistKind.BRING,
        text: request.text,
        createdByUserId: "me",
      }),
    })),
    updateChecklistItem: record("updateChecklistItem", (request: { claimed?: boolean }) => ({
      item: { ...SHEET, claimedByUserId: request.claimed ? "me" : "" },
    })),
    removeChecklistItem: record("removeChecklistItem", () => ({})),
    addExpense: record("addExpense", () => ({ expense: PICNIC })),
    updateExpense: record("updateExpense", () => ({ expense: PICNIC })),
    removeExpense: record("removeExpense", () => ({})),
    settleTransfer: record("settleTransfer", () => ({})),
    createComment: record("createComment", () => ({ comment: comment("c3", ME, "x", true) })),
    deleteComment: record("deleteComment", () => ({ removedCount: 1 })),
  };
  jest.mocked(api).mockReturnValue({ service: () => service } as never);
  signIn();
  return { sent, service };
}

beforeEach(() => {
  jest.clearAllMocks();
});

async function show(children: ReactNode) {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>{children}</QueryClientProvider>
    </SafeAreaProvider>,
  );
}

/** Presses the button of the last alert that is not "cancel". */
async function confirmAlert(alert: jest.SpyInstance) {
  const buttons = alert.mock.calls.at(-1)?.[2] as { style?: string; onPress?(): void }[];
  await act(() => buttons.find((button) => button.style !== "cancel")?.onPress?.());
}

describe("the plan's rows", () => {
  it("open the checklist, the cost split and the comments in the app", async () => {
    server();
    await show(<PlanScreen planId="p1" />);
    expect(await screen.findByTestId("plan-checklist")).toHaveTextContent(/のこり1コ/);
    expect(screen.getByTestId("plan-split")).toHaveTextContent(/支払い1件/);
    expect(screen.getByTestId("plan-comments")).toHaveTextContent(/2件/);
    expect(screen.queryByTestId("plan-web")).toBeNull();

    await act(() => fireEvent.press(screen.getByTestId("plan-checklist")));
    await act(() => fireEvent.press(screen.getByTestId("plan-split")));
    await act(() => fireEvent.press(screen.getByTestId("plan-comments")));
    expect(jest.mocked(router.push).mock.calls.map(([href]) => href)).toEqual([
      "/plans/p1/checklist",
      "/plans/p1/split",
      "/plans/p1/comments",
    ]);
  });
});

describe("PlanChecklistScreen", () => {
  it("adds a thing to bring as the account, and shows it", async () => {
    const { sent } = server();
    await show(<PlanChecklistScreen planId="p1" />);
    expect(await screen.findByText("レジャーシート")).toBeOnTheScreen();

    await act(() => fireEvent.changeText(screen.getByTestId("checklist-input"), " お菓子 "));
    await act(() => fireEvent.press(screen.getByTestId("checklist-add")));
    expect(sent).toEqual([
      {
        method: "addChecklistItem",
        request: { planId: "p1", kind: plans.ChecklistKind.BRING, text: "お菓子" },
      },
    ]);
    expect(await screen.findByText("お菓子")).toBeOnTheScreen();
    expect(screen.getByTestId("checklist-input").props.value).toBe("");
  });

  it("takes an item on, shown at once", async () => {
    const { sent } = server();
    await show(<PlanChecklistScreen planId="p1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("checklist-claim-i1")));
    expect(sent).toEqual([
      { method: "updateChecklistItem", request: { itemId: "i1", claimed: true } },
    ]);
    expect(await screen.findByText("じぶん")).toBeOnTheScreen();
  });

  it("keeps what was typed when the account was switched away meanwhile", async () => {
    const { sent, service } = server();
    service.addChecklistItem = async (request: never) => {
      sent.push({ method: "addChecklistItem", request });
      signIn("another-account");
      return { item: { ...SHEET, id: "i9", text: "お菓子" } };
    };
    await show(<PlanChecklistScreen planId="p1" />);
    await act(async () =>
      fireEvent.changeText(await screen.findByTestId("checklist-input"), "お菓子"),
    );
    await act(() => fireEvent.press(screen.getByTestId("checklist-add")));
    expect(sent).toHaveLength(1);
    expect(screen.queryByTestId("checklist-item-i9")).toBeNull();
    expect(screen.getByTestId("checklist-input").props.value).toBe("お菓子");
  });

  it("asks someone who is not going to answer first", async () => {
    const { service } = server();
    service.getPlan = async () => ({ plan: { ...PLAN, myRsvp: plans.Rsvp.MAYBE } });
    await show(<PlanChecklistScreen planId="p1" />);
    expect(await screen.findByTestId("checklist-going-only")).toBeOnTheScreen();
    expect(screen.queryByTestId("checklist-input")).toBeNull();
    expect(screen.queryByTestId("checklist-claim-i1")).toBeNull();
  });
});

describe("PlanSplitScreen", () => {
  it("shows where the viewer stands, and records a transfer they received", async () => {
    const { sent } = server();
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await show(<PlanSplitScreen planId="p1" />);
    expect(await screen.findByTestId("my-balance")).toHaveTextContent("あと1,500円 もらえるよ");
    expect(screen.getByText("お弁当")).toBeOnTheScreen();

    await act(() => fireEvent.press(screen.getByTestId("transfer-received-yui")));
    await confirmAlert(alert);
    expect(sent).toEqual([
      {
        method: "settleTransfer",
        request: {
          planId: "p1",
          fromUserId: "yui",
          toUserId: "me",
          amount: 1500n,
          currency: "JPY",
        },
      },
    ]);
  });

  it("adds an expense split equally among everyone going", async () => {
    const { sent } = server();
    await show(<PlanSplitScreen planId="p1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("split-add")));
    await act(() => fireEvent.changeText(screen.getByTestId("expense-title"), "ジュース"));
    await act(() => fireEvent.changeText(screen.getByTestId("expense-amount"), "1,000"));
    await act(() => fireEvent.press(screen.getByTestId("expense-save")));

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      method: "addExpense",
      request: {
        planId: "p1",
        expense: {
          title: "ジュース",
          amount: 1000n,
          currency: "JPY",
          paidByUserId: "me",
          method: plans.SplitMethod.EQUAL,
          shares: [{ userId: "yui" }, { userId: "me" }],
        },
      },
    });
    await waitFor(() => expect(screen.queryByTestId("expense-save")).toBeNull());
  });

  it("sends nothing until the exact amounts add up", async () => {
    const { sent } = server();
    await show(<PlanSplitScreen planId="p1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("split-add")));
    await act(() => fireEvent.changeText(screen.getByTestId("expense-title"), "ジュース"));
    await act(() => fireEvent.changeText(screen.getByTestId("expense-amount"), "1000"));
    await act(() => fireEvent.press(screen.getByTestId("expense-method-exact")));
    await act(() => fireEvent.changeText(screen.getByTestId("expense-exact-me"), "400"));
    expect(screen.getByText("合計が合ってないよ（のこり 600円）")).toBeOnTheScreen();
    await act(() => fireEvent.press(screen.getByTestId("expense-save")));
    expect(sent).toEqual([]);
  });

  it("leaves the sheet open when the account was switched away meanwhile", async () => {
    const { sent, service } = server();
    service.addExpense = async (request: never) => {
      sent.push({ method: "addExpense", request });
      signIn("another-account");
      return { expense: PICNIC };
    };
    await show(<PlanSplitScreen planId="p1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("split-add")));
    await act(() => fireEvent.changeText(screen.getByTestId("expense-title"), "ジュース"));
    await act(() => fireEvent.changeText(screen.getByTestId("expense-amount"), "1000"));
    await act(() => fireEvent.press(screen.getByTestId("expense-save")));
    expect(sent).toHaveLength(1);
    expect(screen.getByTestId("expense-save")).toBeOnTheScreen();
  });

  it("changes an expense the viewer paid for", async () => {
    const { sent } = server();
    await show(<PlanSplitScreen planId="p1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("expense-e1")));
    expect(screen.getByTestId("expense-title").props.value).toBe("お弁当");
    await act(() => fireEvent.press(screen.getByTestId("expense-delete")));
    expect(sent).toEqual([{ method: "removeExpense", request: { expenseId: "e1" } }]);
  });
});

describe("PlanCommentsScreen", () => {
  it("lists the comments and writes one on the plan as the account", async () => {
    const { sent } = server();
    await show(<PlanCommentsScreen planId="p1" />);
    expect(await screen.findByText("たのしみ〜！")).toBeOnTheScreen();
    expect(screen.queryByTestId("comment-delete-c1")).toBeNull();

    await act(() =>
      fireEvent.changeText(screen.getByTestId("comment-input"), " レジャーシートある？ "),
    );
    await act(() => fireEvent.press(screen.getByTestId("comment-send")));
    expect(sent).toEqual([
      {
        method: "createComment",
        request: {
          subject: { type: common.SubjectType.PLAN, id: "p1" },
          text: "レジャーシートある？",
        },
      },
    ]);
    await waitFor(() => expect(screen.getByTestId("comment-input").props.value).toBe(""));
  });

  it("deletes the viewer's own comment after asking", async () => {
    const { sent } = server();
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await show(<PlanCommentsScreen planId="p1" />);
    await act(async () => fireEvent.press(await screen.findByTestId("comment-delete-c2")));
    await confirmAlert(alert);
    expect(sent).toEqual([{ method: "deleteComment", request: { commentId: "c2" } }]);
  });

  it("keeps the comment typed when the account was switched away meanwhile", async () => {
    const { sent, service } = server();
    service.createComment = async (request: never) => {
      sent.push({ method: "createComment", request });
      signIn("another-account");
      return { comment: comment("c3", ME, "x", true) };
    };
    await show(<PlanCommentsScreen planId="p1" />);
    await act(async () =>
      fireEvent.changeText(await screen.findByTestId("comment-input"), "やっほー"),
    );
    await act(() => fireEvent.press(screen.getByTestId("comment-send")));
    expect(sent).toHaveLength(1);
    expect(screen.getByTestId("comment-input").props.value).toBe("やっほー");
  });

  it("says so when the plan takes no comments", async () => {
    const { service } = server();
    service.listComments = async () => ({
      comments: [],
      page: { nextCursor: "" },
      totalCount: 0n,
      commentsEnabled: false,
    });
    await show(<PlanCommentsScreen planId="p1" />);
    expect(await screen.findByTestId("comments-off")).toBeOnTheScreen();
    expect(screen.queryByTestId("comment-input")).toBeNull();
  });
});
