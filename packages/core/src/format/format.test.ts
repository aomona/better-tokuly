import { describe, expect, it } from "vitest";
import { testI18n } from "../testing/i18n";
import {
  compactAge,
  compactDuration,
  distanceMeters,
  durationClock,
  formatDistance,
  kmh,
  minuteClock,
  pinAge,
  relativeTime,
} from "./index";
import { polylinePoints } from "./polyline";

const i18n = testI18n();

describe("format", () => {
  const now = 1_800_000_000_000;

  it("says a relative time the language's compact way", () => {
    expect(relativeTime("ja", 12, "minute")).toBe("12分前");
    expect(relativeTime("en", 12, "minute")).toBe("12m ago");
    expect(relativeTime("en", 3, "hour")).toBe("3h ago");
    expect(relativeTime("en", 1, "day")).toBe("1d ago");
  });

  it("writes minutes after midnight as a clock", () => {
    expect(minuteClock(0)).toBe("00:00");
    expect(minuteClock(18 * 60 + 5)).toBe("18:05");
    expect(minuteClock(9 * 60 + 30, "H:mm")).toBe("9:30");
    expect(minuteClock(23 * 60 + 59)).toBe("23:59");
  });

  it("says how long ago in the language shown, from just now to growing units", () => {
    // Within the minute, a note posted a moment ago included: never the pin's English "NOW".
    expect(compactAge(i18n, now - 3_000, now)).toBe("たった今");
    expect(compactAge(i18n, now - 30_000, now)).toBe("たった今");
    expect(compactAge(i18n, now + 5_000, now)).toBe("たった今");
    expect(compactAge(i18n, now - 12 * 60_000, now)).toBe("12分前");
    expect(compactAge(i18n, now - 3 * 3_600_000, now)).toBe("3時間前");
    expect(compactAge(i18n, now - 50 * 3_600_000, now)).toBe("2日前");
    expect(compactAge(testI18n("en"), now - 3_000, now)).toBe("just now");
  });

  it("shows NOW under a fresh pin only, like the original marker pill", () => {
    expect(pinAge(i18n, now - 3_000, now)).toBe("NOW");
    expect(pinAge(i18n, now + 5_000, now)).toBe("NOW");
    expect(pinAge(i18n, now - 30_000, now)).toBe("たった今");
    expect(pinAge(i18n, now - 12 * 60_000, now)).toBe("12分前");
  });

  it("formats stay durations compactly", () => {
    expect(compactDuration("ja", 20_000)).toBe("1分");
    expect(compactDuration("ja", 45 * 60_000)).toBe("45分");
    expect(compactDuration("ja", 3 * 3_600_000)).toBe("3時間");
    expect(compactDuration("ja", 72 * 3_600_000)).toBe("3日");
    expect(compactDuration("en", 3 * 3_600_000)).toBe("3h");
  });

  it("converts speed and distance", () => {
    expect(kmh(5)).toBe(18);
    expect(formatDistance(847)).toBe("850 m");
    expect(formatDistance(8_546)).toBe("8.5 km");
    expect(formatDistance(8_546_100)).toBe("8,546 km");
    expect(formatDistance(1609.344, "mi")).toBe("1.0 mi");
  });

  it("measures great-circle distance", () => {
    const tokyo = { lat: 35.681236, lng: 139.767125 };
    const shibuya = { lat: 35.658034, lng: 139.701636 };
    const d = distanceMeters(tokyo, shibuya);
    expect(d).toBeGreaterThan(6200);
    expect(d).toBeLessThan(6600);
    expect(distanceMeters(tokyo, tokyo)).toBe(0);
  });
});

describe("durationClock", () => {
  it("shows minutes and seconds, and hours once there are any", () => {
    expect(durationClock(7)).toBe("0:07");
    expect(durationClock(754)).toBe("12:34");
    expect(durationClock(3723)).toBe("1:02:03");
    expect(durationClock(90_061)).toBe("25:01:01");
  });

  it("pads the minutes for a running timer, and keeps nonsense at zero", () => {
    expect(durationClock(247, { padMinutes: true })).toBe("04:07");
    expect(durationClock(-5)).toBe("0:00");
    expect(durationClock(Number.NaN)).toBe("0:00");
  });
});

describe("polylinePoints", () => {
  it("decodes Google's reference polyline", () => {
    expect(polylinePoints("_p~iF~ps|U_ulLnnqC_mqNvxq`@")).toEqual([
      [38.5, -120.2],
      [40.7, -120.95],
      [43.252, -126.453],
    ]);
  });

  it("leaves out a point the string was cut off in, and reads nothing from nothing", () => {
    expect(polylinePoints("_p~iF~ps|U_ulL")).toEqual([[38.5, -120.2]]);
    expect(polylinePoints("_p~iF")).toEqual([]);
    expect(polylinePoints("")).toEqual([]);
  });
});
