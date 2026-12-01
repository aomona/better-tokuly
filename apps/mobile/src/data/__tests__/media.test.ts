import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  AbortUploadRequestSchema,
  AbortUploadResponseSchema,
  AssetKind,
  AssetPurpose,
  AssetStatus,
  BatchGetAssetsRequestSchema,
  BatchGetAssetsResponseSchema,
  CompleteUploadRequestSchema,
  CompleteUploadResponseSchema,
  CreateUploadRequestSchema,
  CreateUploadResponseSchema,
  DeleteAssetRequestSchema,
  DeleteAssetResponseSchema,
  GetAssetRequestSchema,
  GetAssetResponseSchema,
  GetLinkPreviewRequestSchema,
  GetLinkPreviewResponseSchema,
  GetUploadPartsRequestSchema,
  GetUploadPartsResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/media/v1/media_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getMediaRuntimeSnapshotForTests, mediaHandlers } from "../features/media.ts";
import { runForget } from "../lifecycle.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { readVault, upsertAccountInVault, writeVault } from "../vault.ts";

function createMemoryStore(initial: Record<string, string> = {}): Store {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
    },
    forget: (k) => {
      map.delete(k);
    },
    has: (k) => map.has(k),
    locked: () => false,
    unlock: async (k) => map.get(k) ?? null,
    protect: async () => {},
    unprotect: async () => {},
    keepKey: async () => {},
    key: async () => null,
  };
}

function createAuthedStore(
  serverUrl: string,
  accountId = "u_me",
  handle = "me",
  token = "tok_media_test",
): Store {
  const store = createMemoryStore();
  let vault = readVault(store);
  vault = upsertAccountInVault(
    vault,
    serverUrl,
    {
      accountId,
      handle,
      displayName: "Me",
      avatarUrl: "",
      token,
      refreshToken: "ref_media_test",
      sessionId: "sess_media_1",
      updatedAt: 1000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
}

function assertJsonSafeFlatValue(value: unknown, path = "root"): void {
  expect(typeof value).not.toBe("bigint");
  expect(value).not.toBeUndefined();
  if (Array.isArray(value)) {
    for (let idx = 0; idx < value.length; idx += 1) {
      assertJsonSafeFlatValue(value[idx], `${path}[${idx}]`);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertJsonSafeFlatValue(v, `${path}.${k}`);
    }
  }
}

function connectErrorResponse(
  status: number,
  connectCode: string,
  message: string,
  tokulyCode = "",
): Response {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (tokulyCode) {
    headers["x-tokuly-error"] = tokulyCode;
  }
  return new Response(
    JSON.stringify({
      code: connectCode,
      message,
      details: tokulyCode ? [{ debug: { code: tokulyCode } }] : [],
    }),
    { status, headers },
  );
}

const activeServers: Array<{ stop: (closeActive?: boolean) => void }> = [];

function startServer(handler: (req: Request) => Response | Promise<Response>): {
  baseUrl: string;
  stop: () => void;
} {
  const srv = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: handler,
  });
  activeServers.push(srv);
  return {
    baseUrl: `http://127.0.0.1:${srv.port}`,
    stop: () => srv.stop(true),
  };
}

describe("media data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  afterEach(() => {
    while (activeServers.length > 0) {
      activeServers.pop()?.stop(true);
    }
  });

  it("exports uniquely prefixed mediaHandlers", () => {
    const keys = Object.keys(mediaHandlers);
    for (const k of keys) {
      expect(k.startsWith("media")).toBe(true);
    }
    expect(keys).toEqual(
      expect.arrayContaining([
        "mediaLoadLibrary",
        "mediaLookupAsset",
        "mediaDeleteAsset",
        "mediaCreateUpload",
        "mediaExecuteUpload",
        "mediaCompleteUpload",
        "mediaAbortUpload",
        "mediaLoadUploadQueue",
        "mediaLoadCaptureState",
        "mediaRegisterCapture",
        "mediaCheckTrimSpec",
        "mediaGetLinkPreview",
      ]),
    );
  });

  it("fails safely when unauthenticated and returns JSON-safe shapes", async () => {
    const store = createMemoryStore();
    const lib = await mediaHandlers.mediaLoadLibrary(["all", false, 1], store);
    expect(lib.error).toContain("ログイン");
    expect(lib.assets).toEqual([]);
    assertJsonSafeFlatValue(lib);

    const minorLib = await mediaHandlers.mediaLoadLibrary(["all", true, 1], store);
    expect(minorLib.limits.isMinor).toBe(true);
    expect(minorLib.limits.requiresModeration).toBe(true);
    expect(minorLib.limits.maxImageBytes).toBe(10 * 1024 * 1024);
    expect(minorLib.limits.maxVideoBytes).toBe(100 * 1024 * 1024);
    expect(minorLib.limits.maxVideoSeconds).toBe(1800);
    assertJsonSafeFlatValue(minorLib);
  });

  it("looks up assets, refreshes library via BatchGetAssets, filters kinds, and deletes assets", async () => {
    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    const calls: string[] = [];

    const { baseUrl } = startServer(async (req) => {
      const url = new URL(req.url);
      calls.push(url.pathname);
      const raw = new Uint8Array(await req.arrayBuffer());

      if (url.pathname === "/tokuly.media.v1.MediaService/GetAsset") {
        const decoded = fromBinary(GetAssetRequestSchema, raw);
        if (decoded.assetId === "asset_story_1") {
          const bytes = toBinary(
            GetAssetResponseSchema,
            create(GetAssetResponseSchema, {
              asset: {
                id: "asset_story_1",
                ownerId: "u_me",
                purpose: AssetPurpose.STORY,
                kind: AssetKind.VIDEO,
                status: AssetStatus.READY,
                contentType: "video/mp4",
                sizeBytes: 4_194_304n,
                fileName: "sunset_story.mp4",
                createdAt: ts,
                progress: 100,
                url: "/cdn/story_1.m3u8",
                video: {
                  durationSeconds: 32.5,
                  width: 1080,
                  height: 1920,
                  frameRate: 30,
                  poster: { url: "/cdn/story_1_poster.jpg", width: 1080, height: 1920 },
                },
                maxDurationSeconds: 45,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }
        return connectErrorResponse(404, "not_found", "not found", "ASSET_NOT_FOUND");
      }

      if (url.pathname === "/tokuly.media.v1.MediaService/BatchGetAssets") {
        const decoded = fromBinary(BatchGetAssetsRequestSchema, raw);
        expect(decoded.assetIds).toContain("asset_story_1");
        const bytes = toBinary(
          BatchGetAssetsResponseSchema,
          create(BatchGetAssetsResponseSchema, {
            assets: [
              {
                id: "asset_story_1",
                ownerId: "u_me",
                purpose: AssetPurpose.STORY,
                kind: AssetKind.VIDEO,
                status: AssetStatus.READY,
                contentType: "video/mp4",
                sizeBytes: 4_194_304n,
                fileName: "sunset_story.mp4",
                createdAt: ts,
                progress: 100,
                url: "/cdn/story_1.m3u8",
                video: {
                  durationSeconds: 32.5,
                  width: 1080,
                  height: 1920,
                  frameRate: 30,
                  poster: { url: "/cdn/story_1_poster.jpg", width: 1080, height: 1920 },
                },
                maxDurationSeconds: 45,
              },
            ],
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      if (url.pathname === "/tokuly.media.v1.MediaService/DeleteAsset") {
        const decoded = fromBinary(DeleteAssetRequestSchema, raw);
        if (decoded.assetId === "asset_in_use") {
          return connectErrorResponse(412, "failed_precondition", "in use", "ASSET_IN_USE");
        }
        expect(decoded.assetId).toBe("asset_story_1");
        const bytes = toBinary(DeleteAssetResponseSchema, create(DeleteAssetResponseSchema, {}));
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      return connectErrorResponse(404, "not_found", "Unhandled");
    });

    const store = createAuthedStore(baseUrl);

    const lookedUp = await mediaHandlers.mediaLookupAsset(["asset_story_1", false], store);
    expect(lookedUp.ok).toBe(true);
    expect(lookedUp.found).toBe(true);
    expect(lookedUp.asset.id).toBe("asset_story_1");
    expect(lookedUp.asset.url).toBe(`${baseUrl}/cdn/story_1.m3u8`);
    expect(lookedUp.asset.previewUrl).toBe(`${baseUrl}/cdn/story_1_poster.jpg`);
    expect(lookedUp.asset.maxDurationSeconds).toBe(45);
    assertJsonSafeFlatValue(lookedUp);

    const libAll = await mediaHandlers.mediaLoadLibrary(["all", false, 1], store);
    expect(libAll.error).toBe("");
    expect(libAll.assets).toHaveLength(1);
    expect(libAll.quota.usedBytes).toBe(4_194_304);
    expect(libAll.quota.readyCount).toBe(1);
    // Learned story limit from server (45s) reflected in limits summary
    expect(libAll.limits.maxStorySeconds).toBe(45);
    assertJsonSafeFlatValue(libAll);

    const libImages = await mediaHandlers.mediaLoadLibrary(["image", false, 1], store);
    expect(libImages.assets).toHaveLength(0);

    const delInUse = await mediaHandlers.mediaDeleteAsset(["asset_in_use"], store);
    expect(delInUse.ok).toBe(false);
    expect(delInUse.error).toContain("使用中");
    assertJsonSafeFlatValue(delInUse);

    const delOk = await mediaHandlers.mediaDeleteAsset(["asset_story_1"], store);
    expect(delOk.ok).toBe(true);
    assertJsonSafeFlatValue(delOk);

    const libAfter = await mediaHandlers.mediaLoadLibrary(["all", false, 1], store);
    expect(libAfter.assets).toHaveLength(0);
    expect(calls).toContain("/tokuly.media.v1.MediaService/BatchGetAssets");
  });

  it("executes full CreateUpload -> uploadAppFile PUT -> CompleteUpload pipeline and handles PUT failures cleanly", async () => {
    const putRequests: Array<{
      path: string;
      method: string;
      contentType: string | null;
      auth: string | null;
    }> = [];
    const rpcCalls: string[] = [];
    let shouldFailPut = false;

    const { baseUrl } = startServer(async (req) => {
      const url = new URL(req.url);
      if (req.method === "PUT" && url.pathname.startsWith("/upload/")) {
        putRequests.push({
          path: url.pathname,
          method: req.method,
          contentType: req.headers.get("content-type"),
          auth: req.headers.get("authorization"),
        });
        if (shouldFailPut) {
          return new Response("storage down", { status: 500 });
        }
        return new Response(null, { status: 200 });
      }

      rpcCalls.push(url.pathname);
      const raw = new Uint8Array(await req.arrayBuffer());

      if (url.pathname === "/tokuly.media.v1.MediaService/CreateUpload") {
        const decoded = fromBinary(CreateUploadRequestSchema, raw);
        expect(decoded.sizeBytes).toBe(204800n);
        const bytes = toBinary(
          CreateUploadResponseSchema,
          create(CreateUploadResponseSchema, {
            assetId: "asset_put_1",
            uploadId: "up_put_1",
            putUrl: "/upload/slot_1",
            putHeaders: { "content-type": decoded.contentType },
            partSizeBytes: 0n,
            partCount: 0,
            maxDurationSeconds: 180,
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      if (url.pathname === "/tokuly.media.v1.MediaService/CompleteUpload") {
        const decoded = fromBinary(CompleteUploadRequestSchema, raw);
        expect(decoded.uploadId).toBe("up_put_1");
        const bytes = toBinary(
          CompleteUploadResponseSchema,
          create(CompleteUploadResponseSchema, {
            asset: {
              id: "asset_put_1",
              ownerId: "u_me",
              purpose: AssetPurpose.NOTE_IMAGE,
              kind: AssetKind.IMAGE,
              status: AssetStatus.READY,
              contentType: "image/jpeg",
              sizeBytes: 204800n,
              fileName: "pic.jpg",
              progress: 100,
              url: "/cdn/pic.webp",
              image: { url: "/cdn/pic.webp", width: 1200, height: 900 },
              maxDurationSeconds: 0,
            },
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      if (url.pathname === "/tokuly.media.v1.MediaService/AbortUpload") {
        const decoded = fromBinary(AbortUploadRequestSchema, raw);
        expect(decoded.uploadId).toBe("up_put_1");
        const bytes = toBinary(AbortUploadResponseSchema, create(AbortUploadResponseSchema, {}));
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      return connectErrorResponse(404, "not_found", "Unhandled");
    });

    const store = createAuthedStore(baseUrl);

    // Rejects invalid path & minor oversized files before hitting server
    const badPath = await mediaHandlers.mediaExecuteUpload(
      ["note_image", "pic.jpg", "image/jpeg", 204800, "/etc/passwd", "", false, 1700000000000],
      store,
    );
    expect(badPath.ok).toBe(false);
    expect(badPath.error).toContain("app:/");

    const minorOver = await mediaHandlers.mediaExecuteUpload(
      [
        "note_image",
        "huge.jpg",
        "image/jpeg",
        15 * 1024 * 1024,
        "app:/uploads/huge.jpg",
        "",
        true,
        1700000000000,
      ],
      store,
    );
    expect(minorOver.ok).toBe(false);
    expect(minorOver.error).toContain("未成年保護モード");
    expect(rpcCalls).toHaveLength(0);

    // Full upload flow succeeds
    const res = await mediaHandlers.mediaExecuteUpload(
      [
        "note_image",
        "pic.jpg",
        "image/jpeg",
        204800,
        "app:/uploads/pic.jpg",
        "",
        false,
        1700000000000,
      ],
      store,
    );
    expect(res.ok).toBe(true);
    expect(res.stage).toBe("ready");
    expect(res.assetId).toBe("asset_put_1");
    expect(res.assetUrl).toBe(`${baseUrl}/cdn/pic.webp`);
    expect(putRequests).toHaveLength(1);
    expect(putRequests[0]).toEqual({
      path: "/upload/slot_1",
      method: "PUT",
      contentType: "image/jpeg",
      auth: "Bearer tok_media_test",
    });
    assertJsonSafeFlatValue(res);

    // Failure during PUT aborts upload cleanly
    shouldFailPut = true;
    const failedPut = await mediaHandlers.mediaExecuteUpload(
      [
        "note_image",
        "pic2.jpg",
        "image/jpeg",
        204800,
        "app:/uploads/pic2.jpg",
        "",
        false,
        1700000001000,
      ],
      store,
    );
    expect(failedPut.ok).toBe(false);
    expect(failedPut.stage).toBe("failed");
    expect(rpcCalls).toContain("/tokuly.media.v1.MediaService/AbortUpload");
    assertJsonSafeFlatValue(failedPut);
  });

  it("handles multipart uploads (GetUploadParts) and slot reserve/complete/abort lifecycle", async () => {
    const { baseUrl } = startServer(async (req) => {
      const url = new URL(req.url);
      const raw = new Uint8Array(await req.arrayBuffer());

      if (url.pathname === "/tokuly.media.v1.MediaService/CreateUpload") {
        const bytes = toBinary(
          CreateUploadResponseSchema,
          create(CreateUploadResponseSchema, {
            assetId: "asset_mp_1",
            uploadId: "up_mp_1",
            putUrl: "",
            partSizeBytes: 5_242_880n,
            partCount: 2,
            maxDurationSeconds: 600,
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      if (url.pathname === "/tokuly.media.v1.MediaService/GetUploadParts") {
        const decoded = fromBinary(GetUploadPartsRequestSchema, raw);
        expect(decoded.uploadId).toBe("up_mp_1");
        expect(decoded.partNumbers).toEqual([1, 2]);
        const bytes = toBinary(
          GetUploadPartsResponseSchema,
          create(GetUploadPartsResponseSchema, {
            parts: [
              { partNumber: 1, putUrl: "/upload/part/1" },
              { partNumber: 2, putUrl: "/upload/part/2" },
            ],
            completedPartNumbers: [1],
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      if (url.pathname === "/tokuly.media.v1.MediaService/CompleteUpload") {
        const bytes = toBinary(
          CompleteUploadResponseSchema,
          create(CompleteUploadResponseSchema, {
            asset: {
              id: "asset_mp_1",
              ownerId: "u_me",
              purpose: AssetPurpose.VIDEO,
              kind: AssetKind.VIDEO,
              status: AssetStatus.FAILED,
              contentType: "video/mp4",
              sizeBytes: 8_000_000n,
              fileName: "long.mp4",
              error: "MEDIA_TOO_LONG",
              maxDurationSeconds: 60,
            },
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      if (url.pathname === "/tokuly.media.v1.MediaService/AbortUpload") {
        const bytes = toBinary(AbortUploadResponseSchema, create(AbortUploadResponseSchema, {}));
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      return connectErrorResponse(404, "not_found", "Unhandled");
    });

    const store = createAuthedStore(baseUrl);

    const mp = await mediaHandlers.mediaExecuteUpload(
      [
        "video",
        "long.mp4",
        "video/mp4",
        8_000_000,
        "app:/uploads/long.mp4",
        "",
        false,
        1700000000000,
      ],
      store,
    );
    expect(mp.ok).toBe(true);
    expect(mp.stage).toBe("parts_pending");
    expect(mp.partCount).toBe(2);
    expect(mp.partSizeBytes).toBe(5_242_880);
    expect(mp.completedParts).toBe(1);
    assertJsonSafeFlatValue(mp);

    const queue = await mediaHandlers.mediaLoadUploadQueue([false, 1], store);
    expect(queue.jobs).toHaveLength(1);
    expect(queue.activeCount).toBe(1);
    assertJsonSafeFlatValue(queue);

    // Completing an asset that fails server-side processing surfaces MEDIA_TOO_LONG cleanly
    const compFail = await mediaHandlers.mediaCompleteUpload(["up_mp_1", 1700000002000], store);
    expect(compFail.ok).toBe(false);
    expect(compFail.stage).toBe("failed");
    expect(compFail.error).toContain("1:00");
    assertJsonSafeFlatValue(compFail);

    // Reserve + Abort flow
    const reserved = await mediaHandlers.mediaCreateUpload(
      ["video", "clip2.mp4", "video/mp4", 8_000_000, "", false, 1700000003000],
      store,
    );
    expect(reserved.ok).toBe(true);
    expect(reserved.uploadId).toBe("up_mp_1");

    const aborted = await mediaHandlers.mediaAbortUpload(["up_mp_1", 1700000004000], store);
    expect(aborted.ok).toBe(true);
    expect(aborted.stage).toBe("aborted");
    assertJsonSafeFlatValue(aborted);
  });

  it("registers capture metadata with EXIF stripping, minor moderation, and duration guards", async () => {
    const { baseUrl } = startServer(async (req) => {
      const url = new URL(req.url);
      if (url.pathname === "/tokuly.media.v1.MediaService/CreateUpload") {
        const bytes = toBinary(
          CreateUploadResponseSchema,
          create(CreateUploadResponseSchema, {
            assetId: "asset_cap_1",
            uploadId: "up_cap_1",
            putUrl: "/upload/cap_1",
            maxDurationSeconds: 60,
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }
      if (req.method === "PUT" && url.pathname === "/upload/cap_1") {
        return new Response(null, { status: 200 });
      }
      if (url.pathname === "/tokuly.media.v1.MediaService/CompleteUpload") {
        const bytes = toBinary(
          CompleteUploadResponseSchema,
          create(CompleteUploadResponseSchema, {
            asset: {
              id: "asset_cap_1",
              purpose: AssetPurpose.STORY,
              kind: AssetKind.VIDEO,
              status: AssetStatus.PROCESSING,
              contentType: "video/mp4",
              sizeBytes: 2_000_000n,
              fileName: "story.mp4",
              progress: 40,
            },
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }
      return connectErrorResponse(404, "not_found", "Unhandled");
    });

    const store = createAuthedStore(baseUrl);

    // Video longer than story limit (60s) is rejected
    const tooLong = await mediaHandlers.mediaRegisterCapture(
      [
        "video",
        "high",
        "story",
        "story.mp4",
        "video/mp4",
        2_000_000,
        90,
        "my story",
        "alt",
        "app:/captures/story.mp4",
        true,
        true,
        1700000000000,
      ],
      store,
    );
    expect(tooLong.ok).toBe(false);
    expect(tooLong.error).toContain("トリム");
    expect(tooLong.moderationPending).toBe(true);

    // Staged photo capture succeeds with EXIF strip & minor flag
    const stagedPhoto = await mediaHandlers.mediaRegisterCapture(
      [
        "photo",
        "standard",
        "note_image",
        "photo.jpg",
        "image/jpeg",
        500_000,
        0,
        "こんにちは",
        "青い空",
        "",
        false,
        true,
        1700000001000,
      ],
      store,
    );
    expect(stagedPhoto.ok).toBe(true);
    expect(stagedPhoto.stage).toBe("staged");
    expect(stagedPhoto.exifStripped).toBe(true);
    expect(stagedPhoto.moderationPending).toBe(true);
    assertJsonSafeFlatValue(stagedPhoto);

    // Valid video capture with uploadNow=true completes upload
    const uploadedVid = await mediaHandlers.mediaRegisterCapture(
      [
        "video",
        "high",
        "story",
        "story.mp4",
        "video/mp4",
        2_000_000,
        45,
        "sunset",
        "",
        "app:/captures/story.mp4",
        true,
        false,
        1700000002000,
      ],
      store,
    );
    expect(uploadedVid.ok).toBe(true);
    expect(uploadedVid.assetId).toBe("asset_cap_1");
    expect(uploadedVid.stage).toBe("processing");

    const capState = await mediaHandlers.mediaLoadCaptureState([true, 1], store);
    expect(capState.captures).toHaveLength(2);
    expect(capState.cameraBridgeReady).toBe(true);
    assertJsonSafeFlatValue(capState);
  });

  it("validates trim specs against duration/minor limits and checks tokuly-trim Phase 3 bridge status", async () => {
    const { baseUrl } = startServer(async (req) => {
      const url = new URL(req.url);
      if (url.pathname === "/tokuly.media.v1.MediaService/GetAsset") {
        const bytes = toBinary(
          GetAssetResponseSchema,
          create(GetAssetResponseSchema, {
            asset: {
              id: "asset_trim_src",
              purpose: AssetPurpose.SHORT,
              kind: AssetKind.VIDEO,
              status: AssetStatus.READY,
              contentType: "video/mp4",
              sizeBytes: 10_000_000n,
              fileName: "raw.mp4",
              video: { durationSeconds: 240 },
              maxDurationSeconds: 180,
            },
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }
      return connectErrorResponse(404, "not_found", "Unhandled");
    });

    const store = createAuthedStore(baseUrl);

    // Valid trim within 180s short limit
    const valid = await mediaHandlers.mediaCheckTrimSpec(
      ["asset_trim_src", "short", 5000, 65000, 0, false],
      store,
    );
    expect(valid.ok).toBe(true);
    expect(valid.valid).toBe(true);
    expect(valid.withinLimit).toBe(true);
    expect(valid.sourceDurationMs).toBe(240000);
    expect(valid.trimmedDurationMs).toBe(60000);
    expect(valid.bridgeModuleName).toBe("tokuly-trim");
    expect(valid.bridgePhase).toBe("phase-3-native");
    expect(valid.bridgeReady).toBe(true);
    expect(valid.canExecuteOnDevice).toBe(true);
    assertJsonSafeFlatValue(valid);

    // Exceeds story 60s limit
    const tooLongStory = await mediaHandlers.mediaCheckTrimSpec(
      ["", "story", 0, 75000, 120000, false],
      store,
    );
    expect(tooLongStory.valid).toBe(false);
    expect(tooLongStory.withinLimit).toBe(false);
    expect(tooLongStory.validationMessage).toContain("上限");

    // Exceeds minor video cap (1800s = 30m)
    const minorCap = await mediaHandlers.mediaCheckTrimSpec(
      ["", "video", 0, 2000 * 1000, 3600 * 1000, true],
      store,
    );
    expect(minorCap.valid).toBe(false);
    expect(minorCap.maxAllowedMs).toBe(1800 * 1000);

    // Too short (< 1000ms) & end beyond source
    const tooShort = await mediaHandlers.mediaCheckTrimSpec(
      ["", "short", 1000, 1500, 10000, false],
      store,
    );
    expect(tooShort.valid).toBe(false);
    expect(tooShort.validationMessage).toContain("1000 ms");

    const pastEnd = await mediaHandlers.mediaCheckTrimSpec(
      ["", "short", 0, 20000, 15000, false],
      store,
    );
    expect(pastEnd.valid).toBe(false);
    expect(pastEnd.validationMessage).toContain("元クリップ");
  });

  it("loads link previews and clears in-memory state cleanly on runForget()", async () => {
    const { baseUrl } = startServer(async (req) => {
      const url = new URL(req.url);
      if (url.pathname === "/tokuly.media.v1.MediaService/GetLinkPreview") {
        const decoded = fromBinary(
          GetLinkPreviewRequestSchema,
          new Uint8Array(await req.arrayBuffer()),
        );
        const bytes = toBinary(
          GetLinkPreviewResponseSchema,
          create(GetLinkPreviewResponseSchema, {
            preview: {
              url: decoded.url,
              title: "Tokuly Guide",
              description: "Docs",
              siteName: "Tokuly",
              imageUrl: "/og.png",
              embedProvider: "tokuly",
              embedId: "note/123",
            },
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }
      if (url.pathname === "/tokuly.media.v1.MediaService/CreateUpload") {
        const bytes = toBinary(
          CreateUploadResponseSchema,
          create(CreateUploadResponseSchema, {
            assetId: "asset_forget_1",
            uploadId: "up_forget_1",
            putUrl: "/upload/f1",
            maxDurationSeconds: 50,
          }),
        );
        return new Response(bytes.slice(), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }
      return connectErrorResponse(404, "not_found", "Unhandled");
    });

    const store = createAuthedStore(baseUrl);

    const preview = await mediaHandlers.mediaGetLinkPreview(["https://example.com/post"], store);
    expect(preview.ok).toBe(true);
    expect(preview.found).toBe(true);
    expect(preview.imageUrl).toBe(`${baseUrl}/og.png`);
    assertJsonSafeFlatValue(preview);

    await mediaHandlers.mediaCreateUpload(
      ["story", "s.mp4", "video/mp4", 1024, "", false, 1700000000000],
      store,
    );
    expect(getMediaRuntimeSnapshotForTests().trackedAssetIds).toContain("asset_forget_1");
    expect(getMediaRuntimeSnapshotForTests().jobIds.length).toBeGreaterThan(0);

    runForget();
    const afterForget = getMediaRuntimeSnapshotForTests();
    expect(afterForget.accountKey).toBe("");
    expect(afterForget.trackedAssetIds).toEqual([]);
    expect(afterForget.jobIds).toEqual([]);
    expect(afterForget.captureIds).toEqual([]);
    expect(afterForget.learnedStorySeconds).toBe(60);
  });
});
