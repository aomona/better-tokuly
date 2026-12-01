import { getTimeZones } from "@vvo/tzdb";

/** A zone to pick: its IANA name and its offset from UTC now, in minutes. */
export interface Zone {
  name: string;
  offsetMinutes: number;
}

let zones: Zone[] | undefined;

/** The IANA zones people pick from (`@vvo/tzdb`: Hermes has no `Intl.supportedValuesOf`), UTC included, by name. */
export function allZones(): Zone[] {
  zones ??= [
    { name: "UTC", offsetMinutes: 0 },
    ...getTimeZones().map(({ name, currentTimeOffsetInMinutes }) => ({
      name,
      offsetMinutes: currentTimeOffsetInMinutes,
    })),
  ].sort((a, b) => a.name.localeCompare(b.name));
  return zones;
}

/** The offset of `name` now; a zone the list lacks (an alias) is looked up through the runtime. */
export function offsetOf(name: string): number | undefined {
  const known = allZones().find((zone) => zone.name === name);
  if (known) return known.offsetMinutes;
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: name, timeZoneName: "longOffset" })
      .formatToParts(new Date())
      .find((candidate) => candidate.type === "timeZoneName")?.value;
    const match = part?.match(/GMT([+-])(\d{2}):(\d{2})/);
    if (!match) return part === "GMT" ? 0 : undefined;
    return (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]));
  } catch {
    return undefined;
  }
}
