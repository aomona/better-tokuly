import { common, create, geo } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  checkInWhere,
  draftCenter,
  nearbyPlaces,
  newPlaceForm,
  placeFormOf,
  placeRequest,
  withLabel,
} from "./editor";

const here = { lat: 35.6595, lng: 139.7005 };
const kindName = (label: geo.PlaceLabel) => `kind-${label}`;

describe("the place form", () => {
  it("names a new home after its kind, and a custom place not at all", () => {
    expect(newPlaceForm({ label: geo.PlaceLabel.HOME }, here, kindName)).toMatchObject({
      name: `kind-${geo.PlaceLabel.HOME}`,
      emoji: "🏠",
      visibility: common.Visibility.PRIVATE,
      radius: 100,
    });
    expect(newPlaceForm({}, here, kindName).name).toBe("");
    expect(draftCenter({ lat: 1, lng: 2 })).toEqual({ lat: 1, lng: 2 });
    expect(draftCenter({ lat: 1 })).toBeNull();
  });

  it("swaps a kind's emoji with the kind, and keeps one picked by hand", () => {
    const form = newPlaceForm({}, here, kindName);
    expect(withLabel(form, geo.PlaceLabel.SCHOOL).emoji).toBe("🏫");
    expect(withLabel({ ...form, emoji: "☕" }, geo.PlaceLabel.SCHOOL).emoji).toBe("☕");
  });

  it("keeps home, school and work private whatever was chosen", () => {
    const form = {
      ...newPlaceForm({ label: geo.PlaceLabel.HOME }, here, kindName),
      visibility: common.Visibility.PUBLIC,
      name: "  家 ",
    };
    expect(placeRequest(form)).toMatchObject({ name: "家", visibility: common.Visibility.PRIVATE });
    expect(placeRequest({ ...form, label: geo.PlaceLabel.CUSTOM }).visibility).toBe(
      common.Visibility.PUBLIC,
    );
  });

  it("starts from an own place, or not at all without its centre", () => {
    const place = create(geo.PlaceSchema, {
      id: "p1",
      name: "カフェ",
      label: geo.PlaceLabel.CUSTOM,
      center: here,
      radiusMeters: 50,
    });
    expect(placeFormOf(place)).toMatchObject({ name: "カフェ", emoji: "📍", radius: 50 });
    expect(placeFormOf(create(geo.PlaceSchema, { id: "p2" }))).toBeNull();
  });
});

describe("checking in here", () => {
  it("offers the places the device is at", () => {
    const at = (id: string, lat: number, radiusMeters = 50) =>
      create(geo.PlaceSearchResultSchema, {
        place: { id, center: { lat, lng: here.lng }, radiusMeters },
      });
    // 0.002° of latitude is about 220 m, 0.01° about 1.1 km.
    const results = [
      at("near", here.lat + 0.002),
      at("far", here.lat + 0.01),
      at("wide", here.lat + 0.01, 1500),
    ];
    expect(nearbyPlaces(results, here).map((place) => place.id)).toEqual(["near", "wide"]);
  });

  it("goes to a place picked, else to the point", () => {
    expect(checkInWhere("p1", here)).toEqual({ case: "placeId", value: "p1" });
    expect(checkInWhere(null, here)).toEqual({ case: "position", value: here });
    expect(checkInWhere(null, null)).toBeUndefined();
  });
});
