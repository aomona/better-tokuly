/** "Asia/Ho_Chi_Minh" → "Asia/Ho Chi Minh". */
export function zoneLabel(zone: string): string {
  return zone.replaceAll("_", " ");
}

/** An offset in minutes as "UTC+9" / "UTC-3:30"; "UTC" for none. */
export function formatUtcOffset(minutes: number): string {
  if (minutes === 0) return "UTC";
  const sign = minutes < 0 ? "-" : "+";
  const hours = Math.floor(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  return `UTC${sign}${hours}${rest ? `:${String(rest).padStart(2, "0")}` : ""}`;
}

/** Zones whose name contains every word of the query (case and `_` insensitive). */
export function searchTimeZones(zones: string[], query: string): string[] {
  const words = query
    .toLowerCase()
    .split(/[\s_/]+/)
    .filter(Boolean);
  if (words.length === 0) return zones;
  return zones.filter((zone) => {
    const name = zone.toLowerCase().replaceAll("_", " ");
    return words.every((word) => name.includes(word));
  });
}
