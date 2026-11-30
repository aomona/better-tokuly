import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { create, notes } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { api } from "#/lib/api";
// The app sets its strings up at start; these screens alone load nothing that does.
import "#/lib/i18n";
import { testQueryClient } from "#/testing/query";
import { ChannelScreen, ChannelsScreen, NewChannelScreen } from "../channels-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));
jest.mock("#/features/session/store", () => ({ useMe: () => ({ user: { id: "me" } }) }));
let mockActive = true;
jest.mock("#/features/session/account", () => ({
  currentAccount: () => ({ userId: "me" }),
  isActive: () => mockActive,
}));

const games = create(notes.NoteChannelSchema, {
  id: "ch1",
  name: "放課後ゲーム部",
  description: "ゲームの話をしよう",
  color: "#4d9dff",
  followerCount: 12n,
  noteCount: 3n,
});
const note = create(notes.NoteSchema, { id: "n1", text: "今日なにする?" });

/** One account's channel service; every write is listed. */
function channelsOf() {
  const written: { name: string; request: unknown }[] = [];
  const client = {
    service: () => ({
      listChannels: async () => ({ channels: [games] }),
      getChannel: async () => ({ channel: games }),
      getChannelTimeline: async () => ({ entries: [{ note }], pinnedNotes: [] }),
      followChannel: async (request: unknown) => {
        written.push({ name: "follow", request });
        return { channel: create(notes.NoteChannelSchema, { ...games, following: true }) };
      },
      createChannel: async (request: unknown) => {
        written.push({ name: "create", request });
        return { channel: create(notes.NoteChannelSchema, { id: "ch9", name: "写真部" }) };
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

describe("note channels", () => {
  it("lists channels and opens one", async () => {
    channelsOf();
    await show(<ChannelsScreen />);
    await fireEvent.press(await screen.findByTestId("channel-ch1"));
    expect(router.push).toHaveBeenCalledWith("/notes/channels/ch1");
    expect(screen.getByText("12人がフォロー")).toBeTruthy();
  });

  it("follows a channel and posts into it", async () => {
    const written = channelsOf();
    await show(<ChannelScreen channelId="ch1" />);
    expect(await screen.findByText("放課後ゲーム部")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("channel-follow"));
    await waitFor(() =>
      expect(written).toEqual([{ name: "follow", request: { channelId: "ch1" } }]),
    );
    await fireEvent.press(screen.getByTestId("channel-post"));
    expect(router.push).toHaveBeenCalledWith("/notes/compose?channel=ch1");
  });

  it("makes a channel with a colour, and opens it", async () => {
    const written = channelsOf();
    await show(<NewChannelScreen />);
    await fireEvent.changeText(screen.getByTestId("channel-name"), "写真部");
    await fireEvent.press(screen.getByTestId("channel-color-2ec4b6"));
    await fireEvent.press(screen.getByTestId("channel-create"));
    await waitFor(() =>
      expect(written).toEqual([
        {
          name: "create",
          request: { name: "写真部", description: "", color: "#2ec4b6", bannerAssetId: "" },
        },
      ]),
    );
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/notes/channels/ch9"));
  });

  it("opens nothing for an account that took over while the channel was made", async () => {
    const written = channelsOf();
    await show(<NewChannelScreen />);
    await fireEvent.changeText(screen.getByTestId("channel-name"), "写真部");
    mockActive = false;
    await fireEvent.press(screen.getByTestId("channel-create"));
    await waitFor(() => expect(written).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(router.replace).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});
