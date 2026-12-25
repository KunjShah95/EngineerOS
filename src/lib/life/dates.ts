/** Local-calendar date helpers. Everything is YYYY-MM-DD in the user's own timezone. */

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromIsoDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = fromIsoDate(s);
  d.setDate(d.getDate() + n);
  return toIsoDate(d);
}

/** Monday of the week containing `s`. */
export function weekStart(s: string): string {
  const d = fromIsoDate(s);
  const offset = (d.getDay() + 6) % 7; // Mon=0 … Sun=6
  d.setDate(d.getDate() - offset);
  return toIsoDate(d);
}

/** "Dec 22 – 28" or "Dec 29 – Jan 4". */
export function formatWeekRange(start: string): string {
  const a = fromIsoDate(start);
  const b = fromIsoDate(addDays(start, 6));
  const month = (d: Date) => d.toLocaleDateString("en-US", { month: "short" });
  return a.getMonth() === b.getMonth()
    ? `${month(a)} ${a.getDate()} – ${b.getDate()}`
    : `${month(a)} ${a.getDate()} – ${month(b)} ${b.getDate()}`;
}

export function today(): string {
  return toIsoDate(new Date());
}
