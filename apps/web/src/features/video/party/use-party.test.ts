import { create, video } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { fromSession } from "./use-party";

const session = (sequence: bigint, positionSeconds: number) =>
  create(video.PartySessionSchema, {
    party: { id: "p", playback: { sequence, positionSeconds, playing: true } },
    self: { id: "me" },
  });

describe("a read of the party", () => {
  it("keeps the newer playback a heartbeat brought while it was on its way", () => {
    // The heartbeat answered with sequence 5 during a reload whose answer was made at sequence 3.
    const held = fromSession(session(5n, 42));
    const read = fromSession(session(3n, 10), held);
    expect(read.playback).toMatchObject({ sequence: 5n, positionSeconds: 42 });
  });

  it("takes the playback it read when that is the newer one", () => {
    const held = fromSession(session(5n, 42));
    const read = fromSession(session(6n, 50), held);
    expect(read.playback).toMatchObject({ sequence: 6n, positionSeconds: 50 });
  });
});
