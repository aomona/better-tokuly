import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { create, geo, social } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { testQueryClient } from "#/testing/query";
import { useFriendsById } from "../data";
import { useLocations } from "../locations-store";
import { MapScreen } from "../map-screen";
import { useSharing } from "../sharing";

// The map is the device's.
const mockFitBounds = jest.fn();
const mockEaseTo = jest.fn();
jest.mock("@maplibre/maplibre-react-native", () => {
  const React = require("react");
  const { View } = require("react-native");
  const Stub = ({ children }: { children?: ReactNode }) =>
    require("react").createElement(View, null, children);
  return {
    Map: Stub,
    Camera: React.forwardRef((_props: unknown, ref: unknown) => {
      React.useImperativeHandle(ref, () => ({ fitBounds: mockFitBounds, easeTo: mockEaseTo }));
      return null;
    }),
    GeoJSONSource: Stub,
    Layer: () => null,
    Marker: Stub,
  };
});
jest.mock("expo-router", () => ({
  router: { push: jest.fn() },
  useFocusEffect: () => undefined,
}));
jest.mock("#/lib/map-style", () => ({ useMapStyle: () => ({}) }));
jest.mock("../data", () => ({
  ...jest.requireActual("../data"),
  useFriendsById: jest.fn(),
  useGhostSettings: () => ({ data: undefined }),
}));
jest.mock("../moments-data", () => ({
  useMapMoments: () => ({
    data: undefined,
    isPending: true,
    isFetching: false,
    refetch: jest.fn(),
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  useLocations.getState().clear();
  jest.mocked(useFriendsById).mockReturnValue({});
  useSharing.setState({
    userId: "me",
    loaded: true,
    choice: null,
    access: {
      servicesEnabled: true,
      foreground: "undetermined",
      background: false,
      approximate: false,
    },
    stopOwed: false,
  });
});

const renderMap = () =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>
        <MapScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );

describe("MapScreen", () => {
  it("shows the sharing state without opening anything, and opens its card on a tap", async () => {
    await renderMap();
    expect(screen.queryByTestId("map-sheet")).toBeNull();
    await fireEvent.press(screen.getByTestId("sharing-status-needsConsent"));
    expect(screen.getByTestId("sharing-needsConsent")).toBeOnTheScreen();
  });

  it("puts the card away with ×, leaving the map clear", async () => {
    await renderMap();
    await fireEvent.press(screen.getByTestId("map-ghost"));
    expect(screen.getByTestId("ghost-panel")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("map-sheet-close"));
    expect(screen.queryByTestId("map-sheet")).toBeNull();
    expect(screen.queryByTestId("sharing-needsConsent")).toBeNull();
  });

  it("invites to add friends when the list has nobody", async () => {
    await renderMap();
    await fireEvent.press(screen.getByTestId("map-friend-list"));
    expect(screen.getByTestId("map-friend-list-empty")).toBeOnTheScreen();
  });

  it("finds friends by handle and keeps the query on returning from their card", async () => {
    jest.mocked(useFriendsById).mockReturnValue({
      friend: create(social.FriendSchema, {
        user: { id: "friend", handle: "alice", displayName: "アリス" },
      }),
      another: create(social.FriendSchema, {
        user: { id: "another", handle: "bob", displayName: "ボブ" },
      }),
    });

    await renderMap();
    await fireEvent.press(screen.getByTestId("map-friend-list"));
    await fireEvent.changeText(screen.getByTestId("map-friend-search"), "＠ALICE");
    expect(screen.queryByTestId("map-friend-bob")).toBeNull();
    await fireEvent.press(screen.getByTestId("map-friend-alice"));
    await fireEvent.press(screen.getByTestId("map-sheet-back"));
    expect(screen.getByTestId("map-friend-search").props.value).toBe("＠ALICE");
    expect(screen.getByTestId("map-friend-alice")).toBeOnTheScreen();
    expect(screen.queryByTestId("map-friend-bob")).toBeNull();
  });

  it("fits all visible friend pins including this device once a location is available", async () => {
    await renderMap();
    expect(screen.getByTestId("map-show-everyone")).toBeDisabled();
    const { upsert, setOwn } = useLocations.getState();
    await act(() => {
      upsert(
        create(geo.FriendLocationSchema, { userId: "friend", position: { lng: 139, lat: 35 } }),
      );
      setOwn({
        lng: 140,
        lat: 34,
        accuracyMeters: 10,
        speedMps: null,
        headingDegrees: null,
        recordedAt: 1000,
      });
    });
    await fireEvent.press(screen.getByTestId("map-show-everyone"));
    expect(mockFitBounds).toHaveBeenCalledWith([139, 34, 140, 35], expect.any(Object));
  });

  it("opens a friend's profile from the map even without a location", async () => {
    jest.mocked(useFriendsById).mockReturnValue({
      friend: create(social.FriendSchema, {
        user: { id: "friend", handle: "alice", displayName: "アリス" },
      }),
    });

    await renderMap();
    await fireEvent.press(screen.getByTestId("map-friend-list"));
    await fireEvent.press(screen.getByTestId("map-friend-alice"));
    await fireEvent.press(screen.getByTestId("friend-card-profile"));

    expect(router.push).toHaveBeenCalledWith({
      pathname: "/u/[handle]",
      params: { handle: "alice" },
    });
  });
});
