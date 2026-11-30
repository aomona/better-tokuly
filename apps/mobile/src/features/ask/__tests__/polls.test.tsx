import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { ask, Code, ConnectError, create, fromDate } from "@tokuly/api";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { PollsScreen } from "../polls-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const friends = ["あおい", "ひなた", "そら", "りん"].map((displayName, index) => ({
  id: `u${index}`,
  handle: `h${index}`,
  displayName,
}));
const active = create(ask.RoundSchema, {
  id: "r1",
  state: ask.RoundState.ACTIVE,
  pollCount: 12,
  answeredCount: 11,
  poll: {
    id: "p12",
    position: 12,
    question: { emoji: "🌟", text: { ja: "いちばん笑顔がすてきなのは?", en: "Best smile?" } },
    choices: friends,
    shufflesLeft: 2,
  },
});
const finished = create(ask.RoundSchema, {
  id: "r1",
  state: ask.RoundState.COOLDOWN,
  nextRoundAt: fromDate(new Date(Date.now() + 3_600_000)),
  rewardCoins: 10n,
});

/** The compliment service of one account; every write is listed. */
function pollsOf(round: () => Promise<ask.Round>) {
  const written: { name: string; request: unknown }[] = [];
  const client = {
    service: () => ({
      getRound: async () => ({ round: await round() }),
      vote: async (request: unknown) => {
        written.push({ name: "vote", request });
        return { round: finished };
      },
      shufflePoll: async (request: unknown) => {
        written.push({ name: "shuffle", request });
        return { round: active };
      },
      skipPoll: async (request: unknown) => {
        written.push({ name: "skip", request });
        return { round: finished };
      },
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
      <QueryClientProvider
        client={testQueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        {children}
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

afterEach(() => jest.clearAllMocks());

describe("compliment polls", () => {
  it("picks a friend, and celebrates the round finished with its reward", async () => {
    const written = pollsOf(async () => active);
    await show(<PollsScreen />);
    expect(await screen.findByText("いちばん笑顔がすてきなのは?")).toBeTruthy();
    expect(screen.getByText("12 / 12")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("ひなたをえらぶ"));
    await waitFor(() =>
      expect(written).toEqual([{ name: "vote", request: { pollId: "p12", userId: "u1" } }]),
    );
    expect(await screen.findByText("おつかれさま!")).toBeTruthy();
    expect(screen.getByText("🪙 +10")).toBeTruthy();
    expect(screen.getByTestId("poll-countdown")).toBeTruthy();
  });

  it("shuffles and skips a poll", async () => {
    const written = pollsOf(async () => active);
    await show(<PollsScreen />);
    await fireEvent.press(await screen.findByTestId("poll-shuffle"));
    await waitFor(() =>
      expect(written.at(-1)).toEqual({ name: "shuffle", request: { pollId: "p12" } }),
    );
    await fireEvent.press(screen.getByTestId("poll-skip"));
    await waitFor(() =>
      expect(written.at(-1)).toEqual({ name: "skip", request: { pollId: "p12" } }),
    );
  });

  it("asks for more friends when there are not enough to vote on", async () => {
    pollsOf(async () => {
      throw new ConnectError("", Code.FailedPrecondition, {
        "x-tokuly-error": "NOT_ENOUGH_FRIENDS",
      });
    });
    await show(<PollsScreen />);
    expect(await screen.findByText("ともだちがもうすこし必要みたい")).toBeTruthy();
  });
});
