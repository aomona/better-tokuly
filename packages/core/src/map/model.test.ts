import { create, fromDate, geo, type MessageInitShape } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  decodePolyline,
  fanOffset,
  ghostRuleFor,
  ghostSummary,
  isBlurred,
  pinState,
  seeEachOther,
  stayMillis,
} from "./model";
import { pinStacks } from "./stacks";

const NOW = Date.UTC(2026, 10, 22, 9, 0, 0);
const at = (minutesAgo: number) => fromDate(new Date(NOW - minutesAgo * 60_000));
const pin = (init: MessageInitShape<typeof geo.FriendLocationSchema>) =>
  create(geo.FriendLocationSchema, {
    position: { lat: 35.66, lng: 139.7 },
    precision: geo.GhostMode.PRECISE,
    ...(init as object),
  });

describe("pinState", () => {
  it("is live for a fresh precise pin and stale after ten minutes", () => {
    expect(pinState(pin({ recordedAt: at(1) }), NOW)).toBe("live");
    expect(pinState(pin({ recordedAt: at(11) }), NOW)).toBe("stale");
  });
  it("gives a blurred pin longer, because its time is coarse", () => {
    expect(pinState(pin({ recordedAt: at(19), precision: geo.GhostMode.BLURRED }), NOW)).toBe(
      "live",
    );
    expect(pinState(pin({ recordedAt: at(45), precision: geo.GhostMode.BLURRED }), NOW)).toBe(
      "stale",
    );
  });
  it("keeps a blurred pin an area however old or paused it is", () => {
    expect(isBlurred(pin({ recordedAt: at(600), precision: geo.GhostMode.BLURRED }))).toBe(true);
    expect(
      isBlurred(pin({ recordedAt: at(0), precision: geo.GhostMode.BLURRED, sharingPaused: true })),
    ).toBe(true);
    expect(isBlurred(pin({ recordedAt: at(0) }))).toBe(false);
  });
  it("is paused when the device said it stopped sharing, whatever the time", () => {
    expect(pinState(pin({ recordedAt: at(0), sharingPaused: true }), NOW)).toBe("paused");
  });
});

describe("stayMillis", () => {
  it("shows time on the spot from five minutes, and never while moving", () => {
    expect(stayMillis(pin({ recordedAt: at(0), stationarySince: at(120) }), NOW)).toBe(
      120 * 60_000,
    );
    expect(stayMillis(pin({ recordedAt: at(0), stationarySince: at(2) }), NOW)).toBeNull();
    expect(
      stayMillis(pin({ recordedAt: at(0), stationarySince: at(120), speedMps: 3 }), NOW),
    ).toBeNull();
  });
});

describe("ghost rules", () => {
  const settings = create(geo.GetGhostSettingsResponseSchema, {
    everyone: { mode: geo.GhostMode.PRECISE },
    overrides: {
      ren: { mode: geo.GhostMode.FROZEN, until: at(-30) },
      mio: { mode: geo.GhostMode.BLURRED, until: at(5) },
    },
  });
  it("uses an override while it runs and the default once it ended", () => {
    expect(ghostRuleFor(settings, "ren", NOW)).toBe(geo.GhostMode.FROZEN);
    expect(ghostRuleFor(settings, "mio", NOW)).toBe(geo.GhostMode.PRECISE);
    expect(ghostRuleFor(settings, "aoi", NOW)).toBe(geo.GhostMode.PRECISE);
  });
  it("summarizes who is hidden", () => {
    expect(ghostSummary(settings, NOW)).toMatchObject({
      mode: geo.GhostMode.FROZEN,
      scope: "some",
      hiddenCount: 1,
    });
    expect(
      ghostSummary(
        create(geo.GetGhostSettingsResponseSchema, { everyone: { mode: geo.GhostMode.PRECISE } }),
        NOW,
      ),
    ).toBeNull();
    expect(
      ghostSummary(
        create(geo.GetGhostSettingsResponseSchema, { everyone: { mode: geo.GhostMode.BLURRED } }),
        NOW,
      ),
    ).toMatchObject({ scope: "everyone" });
  });
  it("only counts a pair as seeing each other when both sides are precise and the pin is fresh", () => {
    expect(seeEachOther(pin({ recordedAt: at(1) }), geo.GhostMode.PRECISE, NOW)).toBe(true);
    expect(seeEachOther(pin({ recordedAt: at(1) }), geo.GhostMode.BLURRED, NOW)).toBe(false);
    expect(
      seeEachOther(
        pin({ recordedAt: at(1), precision: geo.GhostMode.BLURRED }),
        geo.GhostMode.PRECISE,
        NOW,
      ),
    ).toBe(false);
    expect(seeEachOther(pin({ recordedAt: at(60) }), geo.GhostMode.PRECISE, NOW)).toBe(false);
  });
});

describe("pinStacks", () => {
  // Shibuya station, a café 150 m away, and Yokohama.
  const pins = [
    { id: "b", lat: 35.6592, lng: 139.7024 },
    { id: "a", lat: 35.658, lng: 139.7016 },
    { id: "c", lat: 35.4658, lng: 139.6223 },
  ];

  it("stacks the pins that would cover each other, and only those", () => {
    const [stack, ...rest] = pinStacks(pins, 11);
    expect(rest).toEqual([]);
    expect(stack?.ids).toEqual(["a", "b"]);
    expect(stack?.lat).toBeCloseTo(35.6586, 3);
    // Zoomed in until they part.
    expect(stack?.partsAt).toBeGreaterThan(11);
    expect(pinStacks(pins, stack?.partsAt ?? 0)).toEqual([]);
  });

  it("stacks everyone when the whole region fits a thumb", () => {
    expect(pinStacks(pins, 5).map((stack) => stack.ids)).toEqual([["a", "b", "c"]]);
  });

  it("keeps friends in the very same place together at any zoom, and says they never part", () => {
    const same = [
      { id: "a", lat: 35.658, lng: 139.7016 },
      { id: "b", lat: 35.658, lng: 139.7016 },
    ];
    expect(pinStacks(same, 22)).toEqual([
      { ids: ["a", "b"], lat: expect.any(Number), lng: expect.any(Number), partsAt: Infinity },
    ]);
  });

  it("stacks at 46 points on screen at the map's own zoom, between whole zooms too", () => {
    // Two pins on the equator `points` apart on screen at `zoom` (512-point tiles).
    const pair = (points: number, zoom: number) => [
      { id: "a", lat: 0, lng: 0 },
      { id: "b", lat: 0, lng: (points * 360) / (512 * 2 ** zoom) },
    ];
    for (const zoom of [14, 14.5, 14.9]) {
      expect(pinStacks(pair(40, zoom), zoom), `40 at ${zoom}`).toHaveLength(1);
      // Apart enough not to cover each other: both stay on the map.
      expect(pinStacks(pair(60, zoom), zoom), `60 at ${zoom}`).toEqual([]);
    }
  });

  it("is nothing for a lone pin or none", () => {
    expect(pinStacks([], 12)).toEqual([]);
    expect(pinStacks(pins.slice(2), 12)).toEqual([]);
  });
});

describe("fanOffset", () => {
  it("spreads members on a ring wide enough not to overlap", () => {
    const offsets = Array.from({ length: 6 }, (_, i) => fanOffset(i, 6));
    expect(offsets[0]).toEqual([0, -59]);
    expect([fanOffset(0, 2), fanOffset(1, 2)]).toEqual([
      [-44, 0],
      [44, 0],
    ]);
    for (let i = 1; i < offsets.length; i++) {
      const [ax, ay] = offsets[i - 1] as [number, number];
      const [bx, by] = offsets[i] as [number, number];
      expect(Math.hypot(ax - bx, ay - by)).toBeGreaterThan(50);
    }
  });
});

describe("decodePolyline", () => {
  it("decodes the reference example", () => {
    expect(decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@")).toEqual([
      [-120.2, 38.5],
      [-120.95, 40.7],
      [-126.453, 43.252],
    ]);
  });
});
