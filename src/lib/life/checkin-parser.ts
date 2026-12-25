/**
 * Turn a spoken or typed check-in into metric values plus leftover text.
 *
 *   "slept 7 and a half hours, mood 6, energy low, ran 30 minutes, call mom tomorrow"
 *   → { sleep: 7.5, mood: 6, energy: 3, exercise: 30 }, rest: ["call mom tomorrow"]
 *
 * Deliberately rule-based: it runs instantly, offline, with no AI key, and is
 * predictable. Anything it doesn't recognise goes to the inbox untouched.
 */

export interface ParsedCheckin {
  values: Partial<Record<"mood" | "energy" | "sleep" | "exercise", number>>;
  /** Clauses that weren't check-in data — candidates for the inbox. */
  rest: string[];
}

const WORD_NUMBERS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30,
  forty: 40, "forty-five": 45, fifty: 50, sixty: 60, ninety: 90,
};

const LEVEL_WORDS: [RegExp, number][] = [
  [/\b(terrible|awful|exhausted|drained)\b/, 1],
  [/\b(very low|really low|bad)\b/, 2],
  [/\b(low|tired|meh|down)\b/, 3],
  [/\b(okay|ok|fine|alright|average|so-so)\b/, 5],
  [/\b(good|decent)\b/, 6],
  [/\b(high|great|energetic|happy)\b/, 7],
  [/\b(amazing|excellent|fantastic|very high)\b/, 8],
];

const NUM = String.raw`(\d+(?:\.\d+)?|${Object.keys(WORD_NUMBERS).join("|")})`;

function toNumber(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) ? n : WORD_NUMBERS[raw] ?? NaN;
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

/** "6/10" or "6 out of 10" → rescaled onto 1-9; plain "6" stays 6. */
function scaleValue(n: number, outOf?: number): number {
  if (outOf && outOf > 0 && outOf !== 9) n = (n / outOf) * 9;
  return clamp(Math.round(n), 1, 9);
}

function parseScale(clause: string, word: "mood" | "energy"): number | undefined {
  if (!clause.includes(word)) return undefined;
  const numeric = clause.match(new RegExp(String.raw`${word}\D{0,12}?${NUM}(?:\s*(?:/|out of)\s*(\d+))?`));
  if (numeric) {
    const n = toNumber(numeric[1]);
    if (!Number.isNaN(n)) return scaleValue(n, numeric[2] ? Number(numeric[2]) : undefined);
  }
  for (const [re, v] of LEVEL_WORDS) if (re.test(clause)) return v;
  return undefined;
}

function parseSleep(clause: string): number | undefined {
  if (!/\b(slept|sleep|asleep)\b/.test(clause)) return undefined;
  const m = clause.match(new RegExp(String.raw`${NUM}(\s+and\s+a\s+half|\.5)?\s*(?:hours?|hrs?|h\b)?`));
  if (!m) return undefined;
  let n = toNumber(m[1]);
  if (Number.isNaN(n)) return undefined;
  if (m[2] && !m[2].startsWith(".")) n += 0.5;
  const mins = clause.match(new RegExp(String.raw`${NUM}\s*(?:minutes?|mins?)`));
  if (mins && /hours?|hrs?/.test(clause)) n += toNumber(mins[1]) / 60;
  return n > 0 && n <= 16 ? Math.round(n * 4) / 4 : undefined;
}

function parseExercise(clause: string): number | undefined {
  if (!/\b(ran|run|walked|walk|gym|workout|worked out|exercise[d]?|swam|cycled|biked|yoga|lifted|trained)\b/.test(clause)) {
    return undefined;
  }
  const hours = clause.match(new RegExp(String.raw`${NUM}(\s+and\s+a\s+half)?\s*(?:hours?|hrs?)`));
  const mins = clause.match(new RegExp(String.raw`${NUM}\s*(?:minutes?|mins?|m\b)`));
  let total = 0;
  if (hours) total += (toNumber(hours[1]) + (hours[2] ? 0.5 : 0)) * 60;
  if (mins) total += toNumber(mins[1]);
  return total > 0 && total <= 600 ? Math.round(total) : undefined;
}

/** Spoken durations the number patterns don't cover. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/\bhalf an hour\b/g, "30 minutes")
    .replace(/\b(?:an?|one)\s+hour\b/g, "1 hour");
}

/** An "and/then ..." tail that isn't continuing a number. */
const TAIL =
  /\s+(?:and|then)\s+(?!a\s+half\b|an?\s+(?:hour|minute)|\d|(?:one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|fifty|sixty)\b)(.+)$/i;

function hasValue(text: string): boolean {
  const c = normalize(text);
  return (
    parseScale(c, "mood") !== undefined ||
    parseScale(c, "energy") !== undefined ||
    parseSleep(c) !== undefined ||
    parseExercise(c) !== undefined
  );
}

export function parseCheckin(input: string): ParsedCheckin {
  const values: ParsedCheckin["values"] = {};
  const rest: string[] = [];
  const clauses = input
    .split(/[,;\n]|(?<=[a-z0-9])\.(?=\s|$)|\band\s+(?=(?:my\s+)?(?:mood|energy|slept|sleep|ran|walked|gym|worked out|did)\b)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const raw of clauses) {
    // "ran 30 minutes and call the plumber": once a clause holds a value, an
    // "and ..." tail that holds none is its own item.
    const tail = raw.match(TAIL);
    const original = tail && hasValue(raw.slice(0, tail.index)) && !hasValue(tail[1]) ? raw.slice(0, tail.index) : raw;
    if (original !== raw && tail) rest.push(tail[1].trim());
    const clause = normalize(original);
    let used = false;
    for (const key of ["mood", "energy"] as const) {
      const v = values[key] === undefined ? parseScale(clause, key) : undefined;
      if (v !== undefined) {
        values[key] = v;
        used = true;
      }
    }
    const sleep = values.sleep === undefined ? parseSleep(clause) : undefined;
    if (sleep !== undefined) {
      values.sleep = sleep;
      used = true;
    }
    const exercise = parseExercise(clause);
    if (exercise !== undefined) {
      values.exercise = (values.exercise ?? 0) + exercise;
      used = true;
    }
    if (!used) rest.push(original);
  }
  return { values, rest };
}
