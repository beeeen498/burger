// Opening hours of menu items (e.g. breakfast 07:00–11:00).
// The hours come from the database as "HH:MM" or "HH:MM:SS"; they are compared with the
// visitor's own clock (local time).

export interface OpeningHours {
  available_from: string | null;
  available_until: string | null;
}

// -- "07:00:00" → minutes since midnight (420); null if it isn't a valid time --
function toMinutes(time: string): number | null {
  const match = time.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

// -- Is the item open at this moment? Items without hours are always open. --
// Hours that can't be read count as "always open": a typo in the database should not hide food.
// Hours past midnight (22:00–02:00) aren't supported yet, so they count as unreadable too.
export function isOpenAt(item: OpeningHours, now: Date): boolean {
  if (!item.available_from || !item.available_until) return true;
  const from = toMinutes(item.available_from);
  const until = toMinutes(item.available_until);
  if (from === null || until === null || from >= until) {
    console.warn(`Unreadable opening hours: "${item.available_from}"–"${item.available_until}"`);
    return true;
  }
  const current = now.getHours() * 60 + now.getMinutes();
  return current >= from && current < until;
}

// -- "07:00:00"–"11:00:00" → "07:00–11:00" (for the "Available …" label) --
export function hoursLabel(item: OpeningHours): string {
  const short = (time: string | null) => (time ?? "").slice(0, 5);
  return `${short(item.available_from)}–${short(item.available_until)}`;
}
