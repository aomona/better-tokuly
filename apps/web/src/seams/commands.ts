import type { ComponentType } from "react";
import { namespacesOf } from "#/lib/i18n";

/**
 * Commands of the quick search: things to do, offered beside the parts of
 * the app (the hub tiles) while typing — "add the notifications to the deck".
 *
 * A feature default-exports its commands from `src/features/<area>/commands.ts`:
 *
 *   export default [
 *     {
 *       id: "deck-open",
 *       label: "deck:command.open",
 *       icon: Columns3,
 *       tint: "bg-sky",
 *       keywords: ["deck", "デッキ"],
 *       available: deckOffered,
 *       href: "/deck",
 *     },
 *   ] satisfies PaletteCommand[];
 *
 * The file loads with the quick search: keep it small.
 */
export interface PaletteCommand {
  /** Unique across the app: `<area>-<what>`. */
  id: string;
  /** The key of its name, with its namespace. */
  label: string;
  /** The key of what it does, shown beside the name ("デッキに追加"); found by typing too. */
  hint?: string;
  icon: ComponentType<{ className?: string }>;
  /** Background of the icon bubble: one of the ink-on-colour tokens. */
  tint: string;
  /** Other words people look for it by, in both languages. */
  keywords?: string[];
  /** Whether it is offered right now (read when the palette shows its suggestions). */
  available?(): boolean;
  /** Where choosing it goes: an address in the app, which does the rest. */
  href: string;
}

const modules = import.meta.glob<{ default: PaletteCommand[] }>("../features/*/commands.ts", {
  eager: true,
});

export const PALETTE_COMMANDS: PaletteCommand[] = Object.values(modules).flatMap(
  (module) => module.default,
);

/** What `useTranslation` loads before the commands' texts show. */
export const COMMAND_NAMESPACES = namespacesOf(
  PALETTE_COMMANDS.flatMap((command) => [command.label, ...(command.hint ? [command.hint] : [])]),
);
