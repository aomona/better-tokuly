import { Code, ConnectError, create, media } from "@tokuly/api";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { putFile } from "#/platform/transfer";
import { runPost, submitPost, usePosts } from "../posts";

// The edges: the device's file transfer and the API object of the active account.
jest.mock("#/platform/transfer", () => ({
  keepFile: jest.fn(async (_post: string, uri: string) => ({ uri: `kept:${uri}`, size: 10 })),
  forgetFiles: jest.fn(),
  forgetStrayFiles: jest.fn(),
  readQueue: jest.fn(async () => []),
  writeQueue: jest.fn(),
  slicePart: jest.fn(),
  deleteFile: jest.fn(),
  putFile: jest.fn(async () => {}),
}));
jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));

/** A video still being processed once its upload is complete: a draft is made all the same. */
const PROCESSING = create(media.AssetSchema, {
  id: "asset-1",
  status: media.AssetStatus.PROCESSING,
});

function account(name: string, createVideo?: () => Promise<unknown>) {
  const calls: { method: string; request?: unknown }[] = [];
  const record = (method: string, answer: () => unknown) => async (request: unknown) => {
    calls.push({ method, request });
    return answer();
  };
  const mediaService = {
    createUpload: record("createUpload", () => ({
      uploadId: `${name}-upload`,
      assetId: "asset-1",
      putUrl: "https://store/put",
      putHeaders: {},
    })),
    completeUpload: record("completeUpload", () => ({ asset: PROCESSING })),
  };
  const videoService = {
    createVideo: async (request: unknown) => {
      calls.push({ method: "createVideo", request });
      return createVideo ? createVideo() : { video: { summary: { id: "v1", shortId: "short1" } } };
    },
  };
  const object = {
    service: (service: { typeName: string }) =>
      service.typeName === media.MediaService.typeName ? mediaService : videoService,
  };
  return { object, calls };
}

function signIn(sessionId: string, apiObject: object) {
  jest.mocked(api).mockReturnValue(apiObject as never);
  useSessionStore.setState({
    state: { status: "signedIn", sessionId, me: { user: { id: `user-${sessionId}` } } as never },
  });
}

const draft = { channelId: "ch1", title: "文化祭", description: "1日目" };
const file = {
  uri: "file:///clip.mp4",
  kind: "video" as const,
  name: "clip.mp4",
  contentType: "video/mp4",
};

beforeEach(() => {
  jest.clearAllMocks();
  usePosts.setState({ posts: [] });
});

describe("a video upload", () => {
  it("makes a draft once the bytes are in, without waiting for processing", async () => {
    const a = account("a");
    signIn("A", a.object);
    const id = await submitPost({ kind: "video", videoDraft: draft }, [file]);
    await runPost(id);

    expect(a.calls.map((call) => call.method)).toEqual([
      "createUpload",
      "completeUpload",
      "createVideo",
    ]);
    expect(a.calls[0]?.request).toMatchObject({ purpose: media.AssetPurpose.VIDEO });
    expect(a.calls[2]?.request).toMatchObject({ assetId: "asset-1", ...draft });
    // The studio opens the draft by its short ID.
    expect(usePosts.getState().posts[0]).toMatchObject({ status: "done", resultId: "short1" });
  });

  it("counts a draft made before a lost answer as done", async () => {
    const a = account("a", async () => {
      throw new ConnectError(
        "used",
        Code.AlreadyExists,
        new Headers({ "x-tokuly-error": "ASSET_ALREADY_USED" }),
      );
    });
    signIn("A", a.object);
    const id = await submitPost({ kind: "video", videoDraft: draft }, [file]);
    await runPost(id);
    expect(usePosts.getState().posts[0]).toMatchObject({ status: "done", resultId: "" });
  });

  it("never makes the draft as another account", async () => {
    const a = account("a");
    const b = account("b");
    signIn("A", a.object);
    let finishPut = () => {};
    jest.mocked(putFile).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishPut = resolve;
        }),
    );
    const id = await submitPost({ kind: "video", videoDraft: draft }, [file]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    signIn("B", b.object);
    finishPut();
    await runPost(id);

    expect(usePosts.getState().posts[0]?.status).toBe("paused");
    expect(a.calls.map((call) => call.method)).toEqual(["createUpload"]);
    expect(b.calls).toEqual([]);

    // A is back: it goes on where it stopped, as A.
    const again = account("a");
    signIn("A", again.object);
    await runPost(id);
    expect(again.calls.map((call) => call.method)).toEqual(["completeUpload", "createVideo"]);
    expect(b.calls).toEqual([]);
  });
});
