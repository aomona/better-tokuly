import { common, geo } from "@tokuly/api";
import { distanceMeters } from "../format";
import { LABELS, type LatLng, labelMeta, toLatLng } from "./model";

/**
 * Making and changing a place, as every app's editor holds it: the form,
 * what a change of kind does to it, and the request it becomes; and the
 * places near the device a check-in "here" offers.
 */

/** The kinds of place in the order the editor offers them. */
export const LABEL_ORDER = [
  geo.PlaceLabel.HOME,
  geo.PlaceLabel.SCHOOL,
  geo.PlaceLabel.WORK,
  geo.PlaceLabel.CUSTOM,
] as const;

/** A new place's radius, and the bounds and step of the editor's radius control. */
export const RADIUS = { initial: 100, min: 25, max: 1000, step: 25 } as const;

export interface PlaceForm {
  name: string;
  emoji: string;
  label: geo.PlaceLabel;
  center: LatLng;
  radius: number;
  visibility: common.Visibility;
  category: string;
  /** `undefined` leaves the photo as it is; `""` removes it; otherwise a new asset. */
  photoAssetId?: string;
  /** What the photo looks like now (a URL, or a file on the device). */
  photoUrl?: string;
}

/** What a new place starts from: a suggestion or a search hit fills some of it in. */
export interface PlaceDraft {
  lat?: number;
  lng?: number;
  name?: string;
  label?: geo.PlaceLabel;
}

/** A new place at `center`; `kindName` names a home, school or work by its kind. */
export function newPlaceForm(
  draft: PlaceDraft,
  center: LatLng,
  kindName: (label: geo.PlaceLabel) => string,
): PlaceForm {
  const label = draft.label ?? geo.PlaceLabel.CUSTOM;
  return {
    name: draft.name ?? (label === geo.PlaceLabel.CUSTOM ? "" : kindName(label)),
    emoji: labelMeta(label).emoji,
    label,
    center,
    radius: RADIUS.initial,
    visibility: common.Visibility.PRIVATE,
    category: "",
  };
}

/** The spot a draft names, if it names one. */
export function draftCenter(draft: PlaceDraft): LatLng | null {
  return draft.lat !== undefined && draft.lng !== undefined
    ? { lat: draft.lat, lng: draft.lng }
    : null;
}

/** An own place as the editor starts from it; `null` without a centre. */
export function placeFormOf(place: geo.Place): PlaceForm | null {
  const center = toLatLng(place.center);
  if (!center) return null;
  return {
    name: place.name,
    emoji: place.emoji || labelMeta(place.label).emoji,
    label: place.label || geo.PlaceLabel.CUSTOM,
    center,
    radius: place.radiusMeters || RADIUS.initial,
    visibility: place.visibility || common.Visibility.PRIVATE,
    category: place.category,
    photoUrl: place.photo?.url || undefined,
  };
}

/** Emoji that only stand for a kind of place: changing the kind swaps them, a hand-picked one stays. */
const KIND_EMOJI: ReadonlySet<string> = new Set(Object.values(LABELS).map((meta) => meta.emoji));

/** The form with another kind of place. */
export function withLabel(form: PlaceForm, label: geo.PlaceLabel): PlaceForm {
  return {
    ...form,
    label,
    emoji: KIND_EMOJI.has(form.emoji) ? labelMeta(label).emoji : form.emoji,
  };
}

/** Home, work and school are only ever a badge for friends: they stay private. */
export const fixedPrivate = (form: PlaceForm): boolean => form.label !== geo.PlaceLabel.CUSTOM;

export const placeFormValid = (form: PlaceForm): boolean => form.name.trim() !== "";

/** What the form sends, to create a place or (with `placeId`) to change one. */
export function placeRequest(form: PlaceForm) {
  return {
    name: form.name.trim(),
    emoji: form.emoji,
    label: form.label,
    center: form.center,
    radiusMeters: form.radius,
    visibility: fixedPrivate(form) ? common.Visibility.PRIVATE : form.visibility,
    category: form.category,
  };
}

/** The zoom at which a circle of `radiusMeters` comfortably fills a small map. */
export function zoomForRadius(radiusMeters: number): number {
  return Math.max(11, Math.min(17, 16.5 - Math.log2(Math.max(25, radiusMeters) / 100)));
}

/** Places this close to the device are offered for a check-in "here". */
export const NEARBY_METERS = 300;

/** The places of a search around `position` that the device is at (within their radius, or near). */
export function nearbyPlaces(
  results: readonly geo.PlaceSearchResult[],
  position: LatLng,
): geo.Place[] {
  return results.flatMap((result) =>
    result.place?.center &&
    distanceMeters(position, result.place.center) <=
      Math.max(NEARBY_METERS, result.place.radiusMeters)
      ? [result.place]
      : [],
  );
}

/** Where a check-in goes: a place picked, else the point itself. */
export function checkInWhere(
  placeId: string | null | undefined,
  position: LatLng | null | undefined,
) {
  if (placeId) return { case: "placeId", value: placeId } as const;
  if (position) return { case: "position", value: position } as const;
  return undefined;
}
