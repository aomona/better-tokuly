import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { common, create, geo } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { positionSoon } from "#/platform/location";
import { testQueryClient } from "#/testing/query";
import { CheckInScreen } from "../check-in-screen";
import links from "../links";
import { EditPlaceScreen, NewPlaceScreen } from "../place-editor-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));
jest.mock("#/features/session/store", () => ({
  useMe: () => ({ timeZone: "Asia/Tokyo", user: { id: "me" } }),
}));
jest.mock("#/platform/location", () => ({
  positionSoon: jest.fn(),
  RECENT_FIX_MS: 3 * 60_000,
  readLocationAccess: async () => ({ servicesEnabled: true, foreground: "granted" }),
  askForegroundAccess: jest.fn(),
}));
let mockParams: Record<string, string> = {};
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => mockParams,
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

const here = { lat: 35.6595, lng: 139.7005 };
const cafe = create(geo.PlaceSchema, {
  id: "p1",
  ownerId: "me",
  name: "いつものカフェ",
  emoji: "☕",
  label: geo.PlaceLabel.CUSTOM,
  center: { lat: here.lat + 0.001, lng: here.lng },
  radiusMeters: 50,
  visibility: common.Visibility.FRIENDS,
});
const mio = { id: "u2", handle: "mio", displayName: "みお" };

/** The signed-in account's services; what was written is in `written`. */
function signIn() {
  const written: { name: string; request: Record<string, unknown> }[] = [];
  const write = (name: string, answer: unknown) => async (request: Record<string, unknown>) => {
    written.push({ name, request });
    return answer;
  };
  const service = {
    getPlace: async () => ({ place: cafe }),
    reverseGeocode: async () => ({ result: { name: "渋谷", region: "東京都" } }),
    searchPlaces: async () => ({ results: [{ place: cafe, name: cafe.name }] }),
    listFriends: async () => ({ friends: [{ user: mio }], page: { nextCursor: "" } }),
    createPlace: write("create", { place: { id: "new1" } }),
    updatePlace: write("update", { place: { id: "p1" } }),
    checkIn: write("checkIn", { visit: {} }),
  };
  const client = { service: () => service };
  jest.mocked(api).mockReturnValue(client as never);
  jest
    .mocked(currentAccount)
    .mockReturnValue({ sessionId: "s", userId: "me", api: client as never });
  jest.mocked(isActive).mockReturnValue(true);
  return written;
}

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

beforeEach(() => {
  mockParams = {};
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest.mocked(positionSoon).mockResolvedValue({
    ...here,
    accuracyMeters: 10,
    recordedAt: Date.now(),
  } as never);
});
afterEach(() => jest.clearAllMocks());

it("opens new places and their editor here", () => {
  const open = (link: string) => {
    const target = links.find((each) => each.path.test(link));
    const match = target && link.match(target.path);
    return match ? target.screen(match, link) : null;
  };
  expect(open("/places/new")).toBe("/places/new");
  expect(open("/places/p1/edit")).toBe("/places/p1/edit");
  expect(open("/places/p1")).toBe("/places/p1");
});

describe("the place editor", () => {
  it("makes a home where the phone is, private whatever else", async () => {
    mockParams = { label: "home" };
    const written = signIn();
    await show(<NewPlaceScreen />);
    expect((await screen.findByTestId("place-name")).props.value).toBe("おうち");
    expect(await screen.findByText("📍 渋谷・東京都")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("place-radius-more"));
    await fireEvent.press(screen.getByTestId("place-save"));
    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]).toMatchObject({
      name: "create",
      request: {
        name: "おうち",
        emoji: "🏠",
        label: geo.PlaceLabel.HOME,
        center: here,
        radiusMeters: 125,
        visibility: common.Visibility.PRIVATE,
        photoAssetId: "",
      },
    });
    expect(router.replace).toHaveBeenCalledWith("/places/new1");
  });

  it("starts from a search hit's spot and name", async () => {
    mockParams = { lat: "35.7", lng: "139.8", name: "部室" };
    const written = signIn();
    await show(<NewPlaceScreen />);
    await fireEvent.press(await screen.findByTestId("place-save"));
    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]?.request).toMatchObject({ name: "部室", center: { lat: 35.7, lng: 139.8 } });
    expect(positionSoon).not.toHaveBeenCalled();
  });

  it("changes an own place, leaving its photo alone", async () => {
    const written = signIn();
    await show(<EditPlaceScreen placeId="p1" />);
    await fireEvent.changeText(await screen.findByTestId("place-name"), "ひみつのカフェ");
    await fireEvent.press(screen.getByTestId("place-save"));
    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]).toMatchObject({
      name: "update",
      request: {
        placeId: "p1",
        name: "ひみつのカフェ",
        emoji: "☕",
        visibility: common.Visibility.FRIENDS,
        photoAssetId: undefined,
      },
    });
  });
});

describe("checking in", () => {
  it("here, at a place around, with a friend along", async () => {
    const written = signIn();
    await show(<CheckInScreen />);
    await fireEvent.press(await screen.findByTestId("check-in-where-p1"));
    await fireEvent.press(screen.getByTestId("check-in-with"));
    await fireEvent.press(await screen.findByTestId("check-in-friend-mio"));
    await fireEvent.press(screen.getByTestId("check-in-friend-confirm"));
    await fireEvent.press(screen.getByTestId("check-in-submit"));
    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]?.request).toEqual({
      where: { case: "placeId", value: "p1" },
      message: "",
      withUserIds: ["u2"],
    });
  });

  it("here, at the spot itself", async () => {
    const written = signIn();
    await show(<CheckInScreen />);
    expect(await screen.findByText("いまここ(渋谷)")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("check-in-submit"));
    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]?.request).toMatchObject({ where: { case: "position", value: here } });
  });

  it("says so when the phone cannot tell where it is now, and asks again", async () => {
    jest.mocked(positionSoon).mockResolvedValueOnce(null);
    const written = signIn();
    await show(<CheckInScreen />);
    expect(await screen.findByText(/いまどこにいるか、わからなかったよ/)).toBeTruthy();
    expect(screen.getByTestId("check-in-submit").props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByTestId("check-in-retry-position"));
    // The retry is asynchronous: "here" comes back before the check-in can use it.
    expect(await screen.findByText("いまここ(渋谷)")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("check-in-submit"));
    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]?.request).toMatchObject({ where: { case: "position", value: here } });
  });

  it("takes no position from longer ago than a few minutes", async () => {
    jest.mocked(positionSoon).mockResolvedValue({
      ...here,
      accuracyMeters: 10,
      recordedAt: Date.now() - 10 * 60_000,
    } as never);
    signIn();
    await show(<CheckInScreen />);
    expect(await screen.findByText(/いまどこにいるか、わからなかったよ/)).toBeTruthy();
  });
});
