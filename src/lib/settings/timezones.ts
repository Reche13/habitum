
// Some runtimes still report these older names.
const MODERN: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Europe/Kiev": "Europe/Kyiv",
  "America/Godthab": "America/Nuuk",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "Atlantic/Faeroe": "Atlantic/Faroe",
};

export const canonicalZone = (zone: string) => MODERN[zone] ?? zone;

export function zoneLabel(zone: string) {
  const parts = canonicalZone(zone).replaceAll("_", " ").split("/");
  if (parts.length === 1) return parts[0];
  return `${parts.at(-1)}, ${parts.slice(0, -1).join(", ")}`;
}

export type ZoneOption = { value: string; label: string; offset: string; search: string };

function offsetOf(zone: string, now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(now);
  const raw = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  return raw === "GMT" ? "GMT+0" : raw;
}

export function zoneOptions(current: string | null, now: Date): ZoneOption[] {
  const zones = new Map<string, string>();
  for (const zone of ["UTC", ...Intl.supportedValuesOf("timeZone"), ...(current ? [current] : [])]) zones.set(canonicalZone(zone), zone);
  return [...zones]
    .map(([value, original]) => {
      const label = zoneLabel(value);
      const offset = offsetOf(value, now);
      return { value, label, offset, search: `${label} ${value} ${original.replaceAll("_", " ")} ${offset}`.toLowerCase() };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "en"));
}

export function matchesZone(option: ZoneOption, query: string) {
  return query.toLowerCase().replaceAll("_", " ").split(/[\s,/]+/).filter(Boolean).every((word) => option.search.includes(word));
}
