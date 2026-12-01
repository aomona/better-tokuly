/**
 * Footprint logic every app shares: query keys and options, region names,
 * the game around the scratch map (explorer and region levels, readable
 * percentages, which level-ups are new) and imports of location history.
 * The cells turned into the fog and hexagons every app's map draws are
 * `./hexes`, a module of its own.
 */

// The cells as the map draws them are `@tokuly/core/footprints/hexes`: h3-js sets aside 32 MB
// the moment it loads, which only a map should pay for.
export type { FogShapes, FootprintView } from "./hexes";
export {
  IMPORT_FILE_TYPES,
  importFormatKey,
  importKeys,
  importProgress,
  importQueries,
  importRunning,
  importStatusKey,
  staySuggestions,
  suggestionsOfImport,
} from "./imports";
export { footprintKeys, regionName } from "./keys";
export {
  cellsForLevel,
  type ExplorerLevel,
  explorerLevel,
  formatPercent,
  type LevelUps,
  levelUps,
  REGION_MILESTONES,
  type RegionLevel,
  regionLevel,
  type SeenLevels,
} from "./levels";
export { footprintQueries } from "./queries";
