import type { SuggestionGroup as SearchGroup, SearchSuggestion } from "@tokuly/core/search";
import type { PaletteCommand } from "#/seams/commands";
import type { HubTile } from "#/seams/hub";

/** The groups a suggestion list is shown in: search's own, the parts of the app and things to do. */
export type SuggestionGroup = SearchGroup | "destinations" | "commands";

/** One line of the suggestion list under a search field. */
export type Suggestion =
  | SearchSuggestion
  /** A part of the app itself (a hub tile): the wallet, the settings, the question box… */
  | { id: string; group: "destinations"; type: "destination"; tile: HubTile }
  /** Something to do (`#/seams/commands`): add a column to the deck… */
  | { id: string; group: "commands"; type: "command"; command: PaletteCommand };

/** How many parts of the app are offered for one input. */
const MAX_DESTINATIONS = 4;
/** How many commands are offered for one input. */
const MAX_COMMANDS = 6;

/**
 * The hub tiles a text points at: by the tile's name in the current language
 * (`name`) or one of its keywords, ignoring case. The quick search lists them first,
 * so it doubles as the app's launcher.
 */
export function destinationSuggestions(
  text: string,
  tiles: readonly HubTile[],
  name: (tile: HubTile) => string,
): Suggestion[] {
  const query = text.trim().toLowerCase();
  if (!query) return [];
  const matches = (value: string) => value.toLowerCase().includes(query);
  return tiles
    .filter((tile) => matches(name(tile)) || (tile.keywords ?? []).some(matches))
    .slice(0, MAX_DESTINATIONS)
    .map((tile) => ({
      type: "destination",
      group: "destinations",
      id: `destination:${tile.id}`,
      tile,
    }));
}

/**
 * The commands a text points at, among those available now: by their name,
 * what they do (`translate(key)` in the current language) or a keyword, ignoring case.
 */
export function commandSuggestions(
  text: string,
  commands: readonly PaletteCommand[],
  translate: (key: string) => string,
): Suggestion[] {
  const query = text.trim().toLowerCase();
  if (!query) return [];
  const matches = (value: string) => value.toLowerCase().includes(query);
  return commands
    .filter(
      (command) =>
        (command.available?.() ?? true) &&
        (matches(translate(command.label)) ||
          (command.hint !== undefined && matches(translate(command.hint))) ||
          (command.keywords ?? []).some(matches)),
    )
    .slice(0, MAX_COMMANDS)
    .map((command) => ({
      type: "command",
      group: "commands",
      id: `command:${command.id}`,
      command,
    }));
}
