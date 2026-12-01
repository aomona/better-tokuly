import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { common, create, video } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { pickFromLibrary } from "#/features/media/pick";
import { submitPost } from "#/features/media/posts";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import links from "../../links";
import { StudioScreen } from "../studio-screen";
import { UploadScreen } from "../upload-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));
jest.mock("#/features/session/store", () => ({ useMe: () => ({ user: { id: "me" } }) }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({}),
}));
jest.mock("#/features/web/handoff", () => ({
  webScreenHref: (path: string) => `/web?path=${path}`,
}));
// The posts on their way and the device's picker are the edges.
jest.mock("#/features/media/posts", () => ({ submitPost: jest.fn(async () => "post-1") }));
jest.mock("#/features/media/posts-banner", () => ({ PostsBanner: () => null }));
jest.mock("#/features/media/pick", () => ({ pickFromLibrary: jest.fn(), fromPicker: jest.fn() }));
jest.mock("#/features/media/camera-screen", () => ({ CameraScreen: () => null }));

const { VideoStatus, ProcessingState } = video;

const channel = (id: string, name: string, isDefault: boolean) =>
  create(video.ChannelSchema, {
    summary: { id, name, handle: id, subscriberCount: 12n },
    viewCount: 340n,
    viewer: { isDefault },
  });
const main = channel("mio", "みおのチャンネル", true);
const second = channel("sub", "サブ", false);

const draft = create(video.VideoSummarySchema, {
  id: "v1",
  shortId: "s1",
  title: "文化祭の準備",
  status: VideoStatus.DRAFT,
  processing: ProcessingState.PROCESSING,
  visibility: common.Visibility.PRIVATE,
});
const published = create(video.VideoSummarySchema, {
  id: "v2",
  shortId: "s2",
  title: "体育祭ダイジェスト",
  status: VideoStatus.PUBLISHED,
  processing: ProcessingState.READY,
  visibility: common.Visibility.PUBLIC,
  viewCount: 1500n,
});

/**
 * The account's channels and videos. `switchOnWrite` answers every write
 * only after the person switched to another account; what was written is listed.
 */
function signIn({ channels = [main], switchOnWrite = false } = {}) {
  let switched = false;
  const written: { name: string; request: Record<string, unknown> }[] = [];
  const asked: Record<string, unknown>[] = [];
  const write = (name: string, answer: unknown) => async (request: Record<string, unknown>) => {
    written.push({ name, request });
    if (switchOnWrite) switched = true;
    return answer;
  };
  const service = {
    listMyChannels: async () => ({ channels, maxChannels: 5 }),
    listStudioVideos: async (request: Record<string, unknown>) => {
      asked.push(request);
      const status = request.status as video.VideoStatus;
      const all = [draft, published];
      return {
        videos: status === VideoStatus.UNSPECIFIED ? all : all.filter((v) => v.status === status),
        page: { nextCursor: "" },
      };
    },
    publishVideo: write("publish", { video: { summary: { ...published, id: "v1" } } }),
    unpublishVideo: write("unpublish", { video: { summary: draft } }),
    deleteVideo: write("delete", {}),
  };
  const client = { service: () => service };
  jest.mocked(api).mockReturnValue(client as never);
  jest
    .mocked(currentAccount)
    .mockReturnValue({ sessionId: "s", userId: "me", api: client as never });
  jest.mocked(isActive).mockImplementation(() => !switched);
  return { written, asked };
}

function show(children: ReactNode) {
  return render(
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

beforeEach(() => {
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});
afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

it("opens the studio's screens from the server's links", () => {
  const open = (link: string) => {
    const target = links.find((each) => each.path.test(link));
    const match = target && link.match(target.path);
    return match ? target.screen(match) : null;
  };
  expect(open("/studio")).toBe("/studio");
  expect(open("/studio/upload")).toBe("/studio/upload");
});

describe("the studio", () => {
  it("shows the channel and every video with where it stands", async () => {
    signIn();
    await show(<StudioScreen />);
    expect(await screen.findByText("みおのチャンネル")).toBeTruthy();
    expect(screen.getByText("@mio")).toBeTruthy();
    expect(await screen.findByText("文化祭の準備")).toBeTruthy();
    expect(screen.getByText("処理中")).toBeTruthy();
    // Each state is also a filter tab: the chip is the second of its text.
    expect(screen.getAllByText("下書き")).toHaveLength(2);
    expect(screen.getAllByText("公開中")).toHaveLength(2);
  });

  it("welcomes someone without a channel", async () => {
    signIn({ channels: [] });
    await show(<StudioScreen />);
    expect(await screen.findByTestId("studio-welcome")).toBeTruthy();
  });

  it("filters by state", async () => {
    const { asked } = signIn();
    await show(<StudioScreen />);
    await screen.findByText("文化祭の準備");
    await fireEvent.press(screen.getByTestId("studio-filter-draft"));
    await waitFor(() =>
      expect(asked.at(-1)).toMatchObject({ channelId: "mio", status: VideoStatus.DRAFT }),
    );
    await waitFor(() => expect(screen.queryByText("体育祭ダイジェスト")).toBeNull());
  });

  it("switches between channels", async () => {
    const { asked } = signIn({ channels: [main, second] });
    await show(<StudioScreen />);
    await screen.findByText("文化祭の準備");
    await fireEvent.press(screen.getByTestId("studio-channel-sub"));
    await waitFor(() => expect(asked.at(-1)).toMatchObject({ channelId: "sub" }));
  });

  it("publishes a draft from its menu", async () => {
    const { written } = signIn();
    await show(<StudioScreen />);
    await fireEvent.press(await screen.findByTestId("studio-menu-s1"));
    await fireEvent.press(await screen.findByTestId("sheet-publish"));
    // For whom is asked: a draft is private until then.
    expect(written).toHaveLength(0);
    await fireEvent.press(await screen.findByTestId("sheet-friends"));
    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]).toMatchObject({
      name: "publish",
      request: { videoId: "v1", visibility: common.Visibility.FRIENDS },
    });
  });

  it("deletes a video after asking", async () => {
    const { written } = signIn();
    await show(<StudioScreen />);
    await fireEvent.press(await screen.findByTestId("studio-menu-s2"));
    await fireEvent.press(await screen.findByTestId("sheet-delete"));
    const buttons = jest.mocked(Alert.alert).mock.calls[0]?.[2] ?? [];
    expect(written).toHaveLength(0);
    await act(async () => buttons.find((button) => button.style === "destructive")?.onPress?.());
    await waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]).toMatchObject({ name: "delete", request: { videoId: "v2" } });
  });

  it("shows nothing of a publish answered after an account switch", async () => {
    const { written } = signIn({ switchOnWrite: true });
    await show(<StudioScreen />);
    await fireEvent.press(await screen.findByTestId("studio-menu-s1"));
    await fireEvent.press(await screen.findByTestId("sheet-publish"));
    await fireEvent.press(await screen.findByTestId("sheet-public"));
    await waitFor(() => expect(written).toHaveLength(1));
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});

describe("the upload screen", () => {
  const picked = {
    uri: "file:///clip.mp4",
    kind: "video" as const,
    name: "bunkasai_day1.mp4",
    contentType: "video/mp4",
    duration: 95,
  };

  it("starts a video's upload with its title and description, as the channel chosen", async () => {
    signIn({ channels: [main, second] });
    jest.mocked(pickFromLibrary).mockResolvedValue({ media: [picked] });
    await show(<UploadScreen />);
    await fireEvent.press(await screen.findByTestId("studio-channel-sub"));
    await fireEvent.press(await screen.findByTestId("upload-pick"));
    // The file's name is the first title.
    expect((await screen.findByTestId("upload-title")).props.value).toBe("bunkasai day1");
    await fireEvent.changeText(screen.getByTestId("upload-title"), "文化祭 1日目");
    await fireEvent.changeText(screen.getByTestId("upload-description"), "みんなで準備したよ");
    await fireEvent.press(screen.getByTestId("upload-start"));
    await waitFor(() => expect(submitPost).toHaveBeenCalledTimes(1));
    expect(submitPost).toHaveBeenCalledWith(
      {
        kind: "video",
        videoDraft: { channelId: "sub", title: "文化祭 1日目", description: "みんなで準備したよ" },
      },
      [picked],
    );
    expect(router.replace).toHaveBeenCalledWith("/studio");
  });

  it("does not start without a title", async () => {
    signIn();
    jest.mocked(pickFromLibrary).mockResolvedValue({ media: [picked] });
    await show(<UploadScreen />);
    await fireEvent.press(await screen.findByTestId("upload-pick"));
    await fireEvent.changeText(await screen.findByTestId("upload-title"), "  ");
    expect(screen.getByTestId("upload-start").props.accessibilityState.disabled).toBe(true);
  });

  it("refuses a video longer than the server takes", async () => {
    signIn();
    jest.mocked(pickFromLibrary).mockResolvedValue({ media: [{ ...picked, duration: 4 * 3600 }] });
    await show(<UploadScreen />);
    await fireEvent.press(await screen.findByTestId("upload-pick"));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalled());
    expect(screen.queryByTestId("upload-file")).toBeNull();
  });
});
