/**
 * Map logic every app shares: query keys, the rules of a friend's pin (live,
 * stale, moving, blurred, ghost mode), screen clustering and fanning,
 * polylines and distances, the edits that keep live locations current, the
 * rules of reporting the device's own fixes and the map style. The map view,
 * the camera and reading the device's position stay in each app.
 */
export type { GeoFeature, GeoFeatures, GeoGeometry, GeoRing } from "./geojson";
export { mapKeys } from "./keys";
export {
  askedForSnapshot,
  cleared,
  type LiveLocations,
  NO_LOCATIONS,
  withLocation,
  withoutFriend,
  withPresence,
  withSnapshot,
} from "./live";
export {
  BLURRED_STALE_AFTER_MS,
  BUMP_RADIUS_M,
  BUZZ_RADIUS_M,
  byDistance,
  circleRing,
  decodePolyline,
  distanceTo,
  fanOffset,
  ghostRuleFor,
  ghostSummary,
  isBlurred,
  isMoving,
  MOVING_SPEED_MPS,
  type PinState,
  pinState,
  STALE_AFTER_MS,
  seeEachOther,
  stayMillis,
} from "./model";
export {
  finiteOrUndefined,
  isMovingFix,
  type LastReport,
  locationSample,
  MOVED_METERS,
  nextSequence,
  type OwnPosition,
  type ReportCadence,
  type ReportDecision,
  reportDecision,
  type SampleContext,
} from "./reporting";
export {
  openStack,
  type PinStack,
  pinStacks,
  type ScreenPin,
  STACK_POINTS,
  type StackPin,
  screenStacks,
} from "./stacks";
export { buildMapStyle, type MapStyleId, TILE_ZOOMS, type TileConfig } from "./style";
