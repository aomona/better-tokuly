import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { create, shorts, video } from "@tokuly/api";
import { router } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { pickFromLibrary } from "#/features/media/pick";
import { submitPost } from "#/features/media/posts";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { CreateShortScreen } from "../create-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { replace: jest.fn(), push: jest.fn() },
  useNavigation: () => ({ dispatch: jest.fn() }),
  usePreventRemove: jest.fn(),
}));
// The camera and the library are the device's.
jest.mock("react-native-vision-camera", () => ({}));
jest.mock("#/features/media/pick", () => ({ pickFromLibrary: jest.fn(), trimVideo: jest.fn() }));
jest.mock("#/features/media/posts", () => ({ submitPost: jest.fn() }));

const PUBLIC_HINT = "おすすめやタグ、検索にも出るよ";
const LOCKED_NOTE = "鍵アカウントなので、全体に公開してもフォロワーとともだちにだけ届くよ";

function channel(id: string, name: string) {
  return create(video.ChannelSchema, {
    summary: { id, name, handle: id },
  });
}

/** The API of the account in use: its follow settings, channels and one remixable short. */
function account(options: { locked?: boolean; channels?: video.Channel[] } = {}) {
  jest.mocked(api).mockReturnValue({
    service: () => ({
      getFollowSettings: async () => ({ settings: { locked: options.locked ?? false } }),
      listMyChannels: async () => ({ channels: options.channels ?? [channel("c1", "ダンス")] }),
      getShort: async () => ({
        short: create(shorts.ShortSchema, { id: "s-1", channel: { name: "みく" } }),
      }),
      getSound: async () => ({ sound: { id: "snd-1", title: "夏", reusable: true } }),
      suggestSounds: async () => ({ sounds: [] }),
      suggestHashtags: async () => ({ hashtags: [] }),
      listCircles: async () => ({ circles: [] }),
    }),
  } as never);
}

async function open(search = {}) {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>
        <CreateShortScreen search={search} />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

describe("CreateShortScreen", () => {
  beforeEach(() => jest.clearAllMocks());

  it("tells a locked account that public reaches only its followers and friends", async () => {
    account({ locked: true });
    await open();
    expect(await screen.findByTestId("locked-note")).toBeOnTheScreen();
    expect(screen.getAllByText(LOCKED_NOTE).length).toBeGreaterThan(0);
  });

  it("says public reaches everyone for an account that is not locked", async () => {
    account({ locked: false });
    await open();
    fireEvent.press(await screen.findByTestId("short-visibility"));
    expect(await screen.findByText(PUBLIC_HINT)).toBeOnTheScreen();
    expect(screen.queryByTestId("locked-note")).not.toBeOnTheScreen();
  });

  it("asks for a channel first when the account has none", async () => {
    account({ channels: [] });
    await open();
    expect(await screen.findByTestId("short-make-channel")).toBeOnTheScreen();
    expect(screen.queryByTestId("short-composer")).not.toBeOnTheScreen();
  });

  it("starts the caption with a tag from the link, and offers the channel only when there are several", async () => {
    account({ channels: [channel("c1", "A"), channel("c2", "B")] });
    await open({ tag: "ねこ" });
    expect(await screen.findByTestId("short-channel")).toBeOnTheScreen();
    expect(screen.getByTestId("short-caption-input").props.value).toBe("#ねこ ");
  });

  it("posts to the chosen channel with the settings, the sound and the remix it was made from", async () => {
    account();
    jest.mocked(pickFromLibrary).mockResolvedValue({
      media: [{ uri: "file:///v.mp4", kind: "video", name: "v.mp4", contentType: "video/mp4" }],
    });
    await open({ remix: "s-1", kind: "duet", sound: "snd-1" });
    expect(await screen.findByTestId("short-remix-banner")).toBeOnTheScreen();
    expect(await screen.findByTestId("short-picked-sound")).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId("short-pick"));
    await screen.findByTestId("short-video");
    fireEvent.press(screen.getByTestId("short-duet-switch"));
    fireEvent.press(screen.getByTestId("short-post"));
    await screen.findByTestId("short-composer");
    // Posted: the form goes to "my shorts" (after the leave guard went off).
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/shorts/mine"));
    const [draft] = jest.mocked(submitPost).mock.calls[0]!;
    expect(draft).toMatchObject({
      kind: "short",
      short: {
        channelId: "c1",
        allowRemix: true,
        notifySubscribers: true,
        sound: { case: "soundId", value: "snd-1" },
        remix: { shortId: "s-1", kind: "duet" },
      },
    });
  });
});
