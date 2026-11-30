import { geo } from "@tokuly/api";
import type { ClientSource } from "../query";

/**
 * Location history imports (`geo.v1.ImportService`, #952) as every app shows
 * them: a Google Takeout archive, a Google Maps Timeline export or a GPX file
 * is read in the background into the person's own footprints, and its visits
 * become place suggestions to confirm. The screens stay in each app.
 */

type Imports = ClientSource<typeof geo.ImportService>;

export const importKeys = {
  all: ["geo", "imports"] as const,
  list: ["geo", "imports", "list"] as const,
};

/** What the file picker offers: the server tells the format from the content, these only guide the choice. */
export const IMPORT_FILE_TYPES =
  ".zip,.json,.gpx,application/zip,application/json,application/gpx+xml";

export const importQueries = {
  /** The caller's imports, newest first. */
  list: (client: Imports) => ({
    queryKey: importKeys.list,
    queryFn: async () => (await client().listImports({})).imports,
  }),
};

/** Still being read: queued or reading (cancel it, or wait). */
export function importRunning(item: geo.Import): boolean {
  return item.status === geo.ImportStatus.QUEUED || item.status === geo.ImportStatus.READING;
}

/** How far the reading is, 0..1; `undefined` while the size is not known (queued). */
export function importProgress(item: geo.Import): number | undefined {
  const total = Number(item.bytesTotal);
  if (!(total > 0)) return undefined;
  return Math.min(1, Number(item.bytesRead) / total);
}

/** The key of an import's status in the strings (`import.status.<key>`). */
export function importStatusKey(status: geo.ImportStatus): string {
  switch (status) {
    case geo.ImportStatus.QUEUED:
      return "queued";
    case geo.ImportStatus.READING:
      return "reading";
    case geo.ImportStatus.COMPLETED:
      return "completed";
    case geo.ImportStatus.FAILED:
      return "failed";
    case geo.ImportStatus.CANCELLED:
      return "cancelled";
    case geo.ImportStatus.UNDONE:
      return "undone";
    default:
      return "queued";
  }
}

/** The key of a format in the strings (`import.formats.<key>`). */
export function importFormatKey(format: geo.ImportFormat): string {
  switch (format) {
    case geo.ImportFormat.TAKEOUT_RECORDS:
      return "takeoutRecords";
    case geo.ImportFormat.TAKEOUT_SEMANTIC:
      return "takeoutSemantic";
    case geo.ImportFormat.TIMELINE_ANDROID:
    case geo.ImportFormat.TIMELINE_IOS:
      return "timeline";
    case geo.ImportFormat.GPX:
      return "gpx";
    default:
      return "unknown";
  }
}

/** The suggestions one import brought, as `ListPlaceSuggestions` lists them beside the stays'. */
export function suggestionsOfImport(
  suggestions: readonly geo.PlaceSuggestion[],
  importId: string,
): geo.PlaceSuggestion[] {
  return suggestions.filter(
    (suggestion) =>
      suggestion.source === geo.PlaceSuggestionSource.IMPORT &&
      suggestion.importId === importId &&
      suggestion.center !== undefined,
  );
}

/** The suggestions from frequent stays only: what the places screen offers itself. */
export function staySuggestions(
  suggestions: readonly geo.PlaceSuggestion[],
): geo.PlaceSuggestion[] {
  return suggestions.filter((suggestion) => suggestion.source !== geo.PlaceSuggestionSource.IMPORT);
}
