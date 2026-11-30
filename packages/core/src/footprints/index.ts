/**
 * Footprint logic every app shares: query keys and options, region names,
 * the game around the scratch map (explorer and region levels, readable
 * percentages, which level-ups are new), and imports of location history.
 * Drawing the fog stays in each app.
 */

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
