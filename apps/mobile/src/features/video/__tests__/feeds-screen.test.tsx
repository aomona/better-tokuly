import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { create, video } from "@tokuly/api";
import { router } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { FeedsScreen } from "../feeds-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn() }, Stack: { Screen: () => null } }));

/** The video services of a viewer whose home holds `home`, and who uploaded `uploads`. */
function signedIn(home: video.VideoSummary[], uploads: video.VideoSummary[]) {
  const services = {
    getHomeFeed: async () => ({ videos: home }),
    listStudioVideos: async () => ({ videos: uploads }),
  };
  jest.mocked(api).mockReturnValue({ service: () => services } as never);
}

async function show() {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 720 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>
        <FeedsScreen />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

const processing = create(video.VideoSummarySchema, {
  id: "v1",
  shortId: "v1",
  title: "はじめての動画",
  status: video.VideoStatus.SCHEDULED,
  processing: video.ProcessingState.PROCESSING,
  channel: { id: "c1", name: "わたしのチャンネル", handle: "mine" },
});

describe("the video home (#1213)", () => {
  it("asks for a first upload only of someone who has none", async () => {
    signedIn([], []);
    await show();
    expect(await screen.findByText("まだ動画がないよ")).toBeTruthy();
    expect(screen.getByText("最初の1本をアップして、みんなを驚かせよう！")).toBeTruthy();
  });

  it("sends someone whose uploads are not out to the studio instead", async () => {
    signedIn([], [processing]);
    await show();
    expect(await screen.findByText("あなたの動画はスタジオにあるよ")).toBeTruthy();
    expect(screen.queryByText("最初の1本をアップして、みんなを驚かせよう！")).toBeNull();
    await fireEvent.press(screen.getByTestId("video-home-studio"));
    expect(router.push).toHaveBeenCalledWith("/studio");
  });

  it("shows one's own upload on its way, in its state", async () => {
    signedIn([processing], [processing]);
    await show();
    expect(await screen.findByText("はじめての動画")).toBeTruthy();
    expect(screen.getByText("処理中…")).toBeTruthy();
  });
});
