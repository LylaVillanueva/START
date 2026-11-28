/** Local-calendar date helpers. Date keys are YYYY-MM-DD in the device's local time zone. */

const pad = (value: number) => String(value).padStart(2, "0");

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Noon avoids daylight-saving edge cases when shifting days. */
export function fromDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function shiftDateKey(key: string, days: number): string {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

export function monthOf(key: string): string {
  return key.slice(0, 7);
}

export function shiftMonth(month: string, delta: number): string {
  const [year, value] = month.split("-").map(Number);
  const date = new Date(year, value - 1 + delta, 1, 12);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

/** Sunday-first week containing `key`. */
export function weekOf(key: string): string[] {
  const start = fromDateKey(key);
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return localDateKey(date);
  });
}

/** Calendar grid for a month: rows of 7, Sunday first, `null` for padding cells. */
export function monthGrid(month: string): (string | null)[][] {
  const [year, value] = month.split("-").map(Number);
  const first = new Date(year, value - 1, 1, 12);
  const days = new Date(year, value, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: first.getDay() }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(`${month}-${pad(day)}`);
  while (cells.length % 7) cells.push(null);
  const rows: (string | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) rows.push(cells.slice(index, index + 7));
  return rows;
}

/** ISO bounds of a local calendar day, for querying UTC timestamps. */
export function localDayBounds(key: string): { startIso: string; endIso: string } {
  const [year, month, day] = key.split("-").map(Number);
  return { startIso: new Date(year, month - 1, day, 0, 0, 0, 0).toISOString(), endIso: new Date(year, month - 1, day + 1, 0, 0, 0, 0).toISOString() };
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

export function currentTimeHHMM(date = new Date()): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDay(key: string, options: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric" }): string {
  return new Intl.DateTimeFormat("en-PH", options).format(fromDateKey(key));
}

export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat("en-PH", { month: "long", year: "numeric" }).format(fromDateKey(`${month}-01`));
}

/** "Today", "Yesterday", "Tomorrow" or a short date. */
export function relativeDayLabel(key: string, today = localDateKey()): string {
  if (key === today) return "Today";
  if (key === shiftDateKey(today, -1)) return "Yesterday";
  if (key === shiftDateKey(today, 1)) return "Tomorrow";
  return formatDay(key, { weekday: "short", month: "short", day: "numeric" });
}

export function greetingFor(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
