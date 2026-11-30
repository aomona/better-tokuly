import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { create, fromDate, plans } from "@tokuly/api";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { FreeStrip } from "../free";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const user = (id: string) => ({ id, handle: id, displayName: id.toUpperCase() });
const hour = 3_600_000;

/** A friend free for the next two hours, as the server lists her. */
const aoi = () =>
  create(plans.FreeStatusSchema, {
    user: user("aoi"),
    startsAt: fromDate(new Date(Date.now() - hour)),
    endsAt: fromDate(new Date(Date.now() + 2 * hour)),
    note: "カラオケ行きたい〜",
  });

function server(start?: plans.FreeStatus) {
  const calls: string[] = [];
  let mine: plans.FreeStatus | undefined = start;
  const service = {
    listFreeFriends: async () => ({ statuses: [aoi()], mine, page: { nextCursor: "" } }),
    answerFreeStatus: async (request: { userId: string }) => {
      calls.push(`answer:${request.userId}`);
      return { status: { ...aoi(), answeredByMe: true } };
    },
    setFreeStatus: async (request: {
      window: plans.FreeWindow;
      audience: plans.FreeAudience;
      chosenUserIds: string[];
    }) => {
      calls.push(`set:${request.window}:${request.audience}:${request.chosenUserIds.join(",")}`);
      mine = create(plans.FreeStatusSchema, {
        user: user("me"),
        startsAt: fromDate(new Date()),
        endsAt: fromDate(new Date(Date.now() + 3 * hour)),
      });
      return { status: mine };
    },
  };
  jest.mocked(api).mockReturnValue({ service: () => service } as never);
  return calls;
}

async function strip() {
  useSessionStore.setState({
    state: { status: "signedIn", sessionId: "s", me: { user: user("me"), timeZone: "Asia/Tokyo" } },
  } as never);
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 720 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>
        <FreeStrip />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

describe("ひま", () => {
  it("shows a free friend, and answers あそぼ！ once", async () => {
    const calls = server();
    await strip();
    expect(await screen.findByTestId("free-friend-aoi")).toBeOnTheScreen();
    expect(screen.getByText("今ひま")).toBeOnTheScreen();

    await act(() => fireEvent.press(screen.getByTestId("free-asobo-aoi")));
    expect(calls).toEqual(["answer:aoi"]);
    expect(await screen.findByTestId("free-answered")).toBeOnTheScreen();
    expect(screen.getByText("送った")).toBeOnTheScreen();
  });

  it("says ひま with a tap on when, to the friends by default", async () => {
    const calls = server();
    await strip();
    await act(() => fireEvent.press(screen.getByTestId("free-set")));
    await act(() => fireEvent.press(screen.getByTestId("free-window-tonight")));
    expect(calls).toEqual([`set:${plans.FreeWindow.TONIGHT}:${plans.FreeAudience.FRIENDS}:`]);
    expect(await screen.findByTestId("free-mine")).toBeOnTheScreen();
  });

  it("keeps the chosen friends when ひま is changed", async () => {
    const calls = server(
      create(plans.FreeStatusSchema, {
        user: user("me"),
        startsAt: fromDate(new Date()),
        endsAt: fromDate(new Date(Date.now() + hour)),
        audience: plans.FreeAudience.CHOSEN,
        chosen: [user("aoi")],
      }),
    );
    await strip();
    await act(async () => fireEvent.press(await screen.findByTestId("free-mine")));
    expect(screen.getByText("えらんだ1人")).toBeOnTheScreen();
    await act(() => fireEvent.press(screen.getByTestId("free-window-today")));
    expect(calls).toEqual([`set:${plans.FreeWindow.TODAY}:${plans.FreeAudience.CHOSEN}:aoi`]);
  });
});
