import { create, geo } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  importFormatKey,
  importProgress,
  importRunning,
  importStatusKey,
  staySuggestions,
  suggestionsOfImport,
} from "./imports";

/** A message's fields, without its type name (`create` sets that). */
type Fields<T> = Partial<Omit<T, "$typeName" | "$unknown">>;

const anImport = (fields: Fields<geo.Import>) => create(geo.ImportSchema, { id: "i1", ...fields });
const suggestion = (fields: Fields<geo.PlaceSuggestion>) =>
  create(geo.PlaceSuggestionSchema, { center: { lat: 35.68, lng: 139.76 }, ...fields });

describe("imports", () => {
  it("are running while queued or being read, and say how far the reading is", () => {
    expect(importRunning(anImport({ status: geo.ImportStatus.QUEUED }))).toBe(true);
    expect(importRunning(anImport({ status: geo.ImportStatus.READING }))).toBe(true);
    expect(importRunning(anImport({ status: geo.ImportStatus.COMPLETED }))).toBe(false);
    expect(importProgress(anImport({ bytesTotal: 0n }))).toBeUndefined();
    expect(importProgress(anImport({ bytesRead: 25n, bytesTotal: 100n }))).toBe(0.25);
    expect(importProgress(anImport({ bytesRead: 120n, bytesTotal: 100n }))).toBe(1);
  });

  it("name statuses and formats for the strings (both Timeline exports are one)", () => {
    expect(importStatusKey(geo.ImportStatus.UNDONE)).toBe("undone");
    expect(importFormatKey(geo.ImportFormat.TIMELINE_IOS)).toBe("timeline");
    expect(importFormatKey(geo.ImportFormat.TIMELINE_ANDROID)).toBe("timeline");
    expect(importFormatKey(geo.ImportFormat.GPX)).toBe("gpx");
  });

  it("tell an import's suggestions from the stays'", () => {
    const stays = suggestion({ source: geo.PlaceSuggestionSource.STAYS });
    const mine = suggestion({ source: geo.PlaceSuggestionSource.IMPORT, id: "s1", importId: "i1" });
    const other = suggestion({
      source: geo.PlaceSuggestionSource.IMPORT,
      id: "s2",
      importId: "i2",
    });
    const all = [stays, mine, other];
    expect(suggestionsOfImport(all, "i1")).toEqual([mine]);
    expect(staySuggestions(all)).toEqual([stays]);
  });
});
