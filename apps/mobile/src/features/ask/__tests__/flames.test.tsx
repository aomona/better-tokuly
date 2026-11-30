import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { ask, create } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { FlamesScreen } from "../flames-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock("expo-crypto", () => ({ randomUUID: () => "key-1" }));
jest.mock("#/features/session/store", () => ({ useMe: () => ({ user: { id: "me" } }) }));

const smile = { emoji: "🌟", text: { ja: "いちばん笑顔がすてきなのは?", en: "Best smile?" } };
const flame = create(ask.FlameSchema, {
  id: "f1",
  question: smile,
  seen: false,
  nextHintPrice: 30n,
});
const hinted = create(ask.FlameSchema, {
  id: "f1",
  question: smile,
  seen: true,
  hints: [{ kind: 1, text: { ja: "同じクラスの人だよ", en: "Same class" } }],
  nextHintPrice: 60n,
});

/** One account's compliment, box and wallet services with `coins`; every write is listed. */
function flamesOf(coins: bigint) {
  const written: { name: string; request: unknown }[] = [];
  const write =
    (name: string, answer: unknown = {}) =>
    async (request: unknown) => {
      written.push({ name, request });
      return answer;
    };
  const client = {
    service: () => ({
      listFlames: async () => ({ flames: [flame] }),
      getFlameSummary: async () => ({
        summary: {
          total: 3,
          thisWeek: 1,
          unseen: 1,
          topQuestions: [{ question: smile, count: 2 }],
        },
      }),
      getTopFlames: async () => ({
        entries: [{ rank: 1, count: 3, user: { id: "me", displayName: "わたし" } }],
      }),
      markFlamesSeen: write("seen", { unseen: 0 }),
      buyHint: write("buy", { flame: hinted, coinsSpent: 30n }),
      blockSender: write("block"),
      getBalance: async () => ({ balance: { coins, version: 1n } }),
    }),
  };
  jest.mocked(api).mockReturnValue(client as never);
  signedIn();
  return written;
}

/** Signed in as one account; `switchAfter` makes another take over once a write was sent. */
function signedIn({ switchAfter = false } = {}) {
  let switched = false;
  jest.mocked(currentAccount).mockImplementation(() => {
    if (switchAfter) switched = true;
    return { sessionId: "s", userId: "me", api: jest.mocked(api)() } as never;
  });
  jest.mocked(isActive).mockImplementation(() => !switched);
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
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe("flames", () => {
  it("shows the flames, the summary and the ranking, and marks them seen", async () => {
    const written = flamesOf(100n);
    await show(<FlamesScreen />);
    // The total in the summary, and the viewer's count in the ranking.
    expect(await screen.findAllByText("🔥3")).toHaveLength(2);
    expect(screen.getAllByText("いちばん笑顔がすてきなのは?").length).toBeGreaterThan(0);
    expect(screen.getByText("NEW")).toBeTruthy();
    expect(screen.getByText("あなた")).toBeTruthy();
    await waitFor(() => expect(written).toEqual([{ name: "seen", request: { all: true } }]));
  });

  it("buys a hint once confirmed, with the balance before and after", async () => {
    const written = flamesOf(100n);
    await show(<FlamesScreen />);
    await fireEvent.press(await screen.findByTestId("flame-buy-hint"));
    expect(await screen.findByTestId("hint-after")).toBeTruthy();
    expect(screen.getByText("🪙70")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("hint-confirm"));
    await waitFor(() =>
      expect(written.at(-1)).toEqual({
        name: "buy",
        request: { flameId: "f1", idempotencyKey: "key-1" },
      }),
    );
    expect(await screen.findByText("同じクラスの人だよ")).toBeTruthy();
  });

  it("sends someone short of coins to the wallet instead", async () => {
    const written = flamesOf(10n);
    await show(<FlamesScreen />);
    await fireEvent.press(await screen.findByTestId("flame-buy-hint"));
    expect(await screen.findByText("コインが20たりないよ")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("hint-to-wallet"));
    expect(router.push).toHaveBeenCalledWith("/wallet");
    expect(written.some((entry) => entry.name === "buy")).toBe(false);
  });

  it("keeps a hint bought for an account that is no longer in use out of the list", async () => {
    const written = flamesOf(100n);
    await show(<FlamesScreen />);
    await fireEvent.press(await screen.findByTestId("flame-buy-hint"));
    await screen.findByTestId("hint-after");
    signedIn({ switchAfter: true });
    await fireEvent.press(screen.getByTestId("hint-confirm"));
    await waitFor(() => expect(written.at(-1)?.name).toBe("buy"));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.queryByText("同じクラスの人だよ")).toBeNull();
  });
});
