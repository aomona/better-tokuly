import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Code, ConnectError, create, fromDate, geo, identity } from "@tokuly/api";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount, isActive } from "#/features/session/account";
import { api, profileClient } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { FootprintsScreen } from "../footprints-screen";
import links from "../links";

jest.mock("#/lib/api", () => ({
  api: jest.fn(),
  apiWith: jest.fn(),
  authClient: jest.fn(),
  profileClient: jest.fn(),
}));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));
jest.mock("#/features/session/store", () => ({
  useMe: () => ({ timeZone: "Asia/Tokyo", user: { id: "me" } }),
}));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), navigate: jest.fn() },
  Stack: { Screen: () => null },
}));

// The map is the device's.
jest.mock("@maplibre/maplibre-react-native", () => {
  const { View } = require("react-native");
  const Stub = ({ children }: { children?: ReactNode }) =>
    require("react").createElement(View, null, children);
  return {
    Map: Stub,
    Camera: require("react").forwardRef(() => null),
    GeoJSONSource: Stub,
    Layer: () => null,
  };
});

const tokyo = create(geo.RegionSchema, {
  id: "JP-13",
  kind: geo.RegionKind.ADMIN1,
  name: "Tokyo",
  localName: "東京都",
  countryCode: "JP",
});

/**
 * One account's footprint service; `switchOnSeen` lets another account take
 * over while the recap is marked seen, `boardDown` fails the ranking,
 * `cellsWithheld` keeps the cells from this viewer, `statsWithheld` the numbers too.
 */
function footprintsOf({
  cells = 125,
  switchOnSeen = false,
  boardDown = false,
  cellsWithheld = false,
  statsWithheld = false,
} = {}) {
  let switched = false;
  let seen = false;
  const asked: unknown[] = [];
  const client = {
    service: () => ({
      getStats: async (request: unknown) => {
        asked.push(request);
        if (statsWithheld) throw new ConnectError("footprints are private", Code.PermissionDenied);
        return create(geo.GetFootprintStatsResponseSchema, {
          totalCellCount: BigInt(cells),
          countryCount: 1,
          world: { exploredKm2: 3.2 },
          regions: cells
            ? [{ region: tokyo, percent: 0.24, cellCount: BigInt(cells), exploredKm2: 3.2 }]
            : [],
        });
      },
      getCells: async (request: unknown) => {
        asked.push({ cells: request });
        if (cellsWithheld) throw new ConnectError("footprints are private", Code.PermissionDenied);
        return create(geo.GetCellsResponseSchema, { cells: [], resolution: 9 });
      },
      getProfile: async (request: unknown) => {
        asked.push({ profile: request });
        return create(identity.GetProfileResponseSchema, {
          profile: { user: { id: "u2", handle: "mio", displayName: "みお" } },
        });
      },
      getLeaderboard: async () => {
        if (boardDown) throw new ConnectError("no network", Code.Unavailable);
        return create(geo.GetLeaderboardResponseSchema, {
          entries: [
            {
              rank: 1,
              user: { id: "u2", handle: "mio", displayName: "みお" },
              percent: 0.5,
              cellCount: 300n,
            },
            {
              rank: 2,
              user: { id: "me", handle: "me", displayName: "わたし" },
              percent: 0.24,
              cellCount: 125n,
            },
          ],
        });
      },
      getRecap: async ({ markSeen }: { markSeen: boolean }) => {
        asked.push({ markSeen });
        if (markSeen && switchOnSeen) switched = true;
        const fresh = !seen;
        if (markSeen) seen = true;
        return create(geo.GetRecapResponseSchema, {
          newCellCount: fresh ? 12n : 0n,
          distanceMeters: 1500,
          // 2 May, 05:00 in Tokyo.
          since: fromDate(new Date("2026-05-01T20:00:00Z")),
        });
      },
    }),
  };
  jest.mocked(api).mockReturnValue(client as never);
  jest.mocked(profileClient).mockReturnValue(client.service() as never);
  jest
    .mocked(currentAccount)
    .mockReturnValue({ sessionId: "s1", userId: "me", api: client as never });
  jest.mocked(isActive).mockImplementation(() => !switched);
  return asked;
}

async function show(children: ReactNode) {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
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

describe("the footprints screen", () => {
  it("shows the account's own level, regions and ranking", async () => {
    const asked = footprintsOf();
    await show(<FootprintsScreen />);
    // 125 cells: Lv.6 (5·25 = 125), a townie.
    expect(await screen.findByText("6")).toBeTruthy();
    expect(screen.getByText("まちの探検家")).toBeTruthy();
    expect(screen.getByText("東京都を 0.24% 開拓した!")).toBeTruthy();
    expect(await screen.findByTestId("footprints-rank-u2")).toBeTruthy();
    // Only the account's own numbers are asked for.
    expect(asked).toContainEqual({ userId: "" });
  });

  it("starts in the fog before anything is uncovered", async () => {
    footprintsOf({ cells: 0 });
    await show(<FootprintsScreen />);
    expect(await screen.findByText("まだ霧の中…!")).toBeTruthy();
  });

  it("dates the recap on the account's calendar, not the phone's", async () => {
    footprintsOf();
    await show(<FootprintsScreen />);
    await screen.findByTestId("footprints-recap");
    expect(screen.getByText(/5月2日 から/)).toBeTruthy();
  });

  it("says when the ranking cannot be read, instead of calling the account alone", async () => {
    footprintsOf({ boardDown: true });
    await show(<FootprintsScreen />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByText("まだ誰もいないよ")).toBeNull();
    expect(screen.queryByText("ともだちを追加")).toBeNull();
  });

  it("marks the recap seen when the person says so", async () => {
    const asked = footprintsOf();
    await show(<FootprintsScreen />);
    await fireEvent.press(await screen.findByTestId("footprints-recap-seen"));
    await waitFor(() => expect(screen.queryByTestId("footprints-recap")).toBeNull());
    expect(asked).toContainEqual({ markSeen: true });
  });

  it("leaves the recap alone when another account took over meanwhile", async () => {
    footprintsOf({ switchOnSeen: true });
    await show(<FootprintsScreen />);
    await fireEvent.press(await screen.findByTestId("footprints-recap-seen"));
    await waitFor(() => expect(currentAccount).toHaveBeenCalled());
    expect(screen.getByTestId("footprints-recap")).toBeTruthy();
  });

  it("shows the fog and a friend's numbers on their footprints", async () => {
    const asked = footprintsOf();
    await show(<FootprintsScreen userId="u2" />);
    expect(await screen.findByText("みおのあしあと")).toBeTruthy();
    expect(screen.getByText("125 マス開拓中!")).toBeTruthy();
    expect(await screen.findByTestId("footprint-map")).toBeTruthy();
    expect(asked).toContainEqual({ userId: "u2" });
    expect(
      asked.some(
        (request) => typeof request === "object" && request !== null && "cells" in request,
      ),
    ).toBe(true);
  });
});

describe("a friend who keeps their cells", () => {
  it("shows their numbers without a map", async () => {
    footprintsOf({ cellsWithheld: true });
    await show(<FootprintsScreen userId="u2" />);
    expect(await screen.findByText("125 マス開拓中!")).toBeTruthy();
    await waitFor(() => expect(screen.queryByTestId("footprint-map")).toBeNull());
  });
});

describe("a friend who keeps their footprints", () => {
  it("says they are secret, not that there are none", async () => {
    footprintsOf({ statsWithheld: true });
    await show(<FootprintsScreen userId="u2" />);
    expect(await screen.findByText("みおのあしあとはひみつ")).toBeTruthy();
    expect(screen.queryByText("みおのあしあとはまだないみたい")).toBeNull();
    expect(screen.queryByTestId("footprint-map")).toBeNull();
  });
});

describe("footprint links", () => {
  it("open the own and a friend's footprints here", () => {
    const [own] = links;
    expect(own?.screen("/footprints".match(own.path)!, "/footprints")).toBe("/footprints");
    expect(own?.screen("/footprints".match(own.path)!, "/footprints?user=u2")).toBe(
      "/footprints?user=u2",
    );
  });
});
