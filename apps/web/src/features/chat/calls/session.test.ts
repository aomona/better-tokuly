import { VideoPresets } from "livekit-client";
import { describe, expect, it } from "vitest";
import { cameraCapture, cameraPublish, facesThePerson } from "./session";

describe("the camera of a call", () => {
  it("asks for the camera facing the person, in 720p, unless it was turned around", () => {
    expect(cameraCapture(VideoPresets, true)).toEqual({
      facingMode: "user",
      resolution: VideoPresets.h720.resolution,
    });
    expect(cameraCapture(VideoPresets, false).facingMode).toBe("environment");
  });

  it("sends the camera in simulcast layers under the full picture", () => {
    const publish = cameraPublish(VideoPresets);
    expect(publish.simulcast).toBe(true);
    expect(publish.videoSimulcastLayers).toEqual([VideoPresets.h180, VideoPresets.h360]);
    expect(publish.videoEncoding).toEqual(VideoPresets.h720.encoding);
  });

  it("knows whether the camera faces the person from what the browser says, else from what was asked", () => {
    expect(facesThePerson("user")).toBe(true);
    expect(facesThePerson("environment", true)).toBe(false);
    // A computer's webcam says nothing and faces the person; a phone that says nothing keeps what was asked.
    expect(facesThePerson(undefined)).toBe(true);
    expect(facesThePerson(undefined, false)).toBe(false);
  });
});
