/**
 * Parsers for the free-form cells in the original spreadsheet.
 * Pure functions, covered by parse.test.ts.
 */

export const KG_PER_LB = 0.45359237;
export const M_PER_YD = 0.9144;

export const lbToKg = (lb: number) => (lb * KG_PER_LB).toFixed(3);
export const ydToM = (yd: number) => (yd * M_PER_YD).toFixed(2);

/** A weight cell: "60", "85-65" (drop from 85 to 65), "35/32.5" (left/right), blank or "0". */
export type WeightCell =
  | { kind: "single"; lb: number }
  | { kind: "range"; startLb: number; endLb: number }
  | { kind: "split"; leftLb: number; rightLb: number }
  | null;

export function parseWeight(raw: string | undefined): WeightCell {
  const v = (raw ?? "").trim();
  if (!v) return null;
  let m = v.match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/);
  if (m) return { kind: "range", startLb: Number(m[1]), endLb: Number(m[2]) };
  m = v.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (m) return { kind: "split", leftLb: Number(m[1]), rightLb: Number(m[2]) };
  const n = Number(v);
  if (Number.isFinite(n)) return n > 0 ? { kind: "single", lb: n } : null;
  return null;
}

/** A reps cell: "10", "6-10" (range), blank. */
export type RepsCell = { min: number; max: number } | null;

export function parseReps(raw: string | undefined): RepsCell {
  const v = (raw ?? "").trim();
  if (!v) return null;
  const m = v.match(/^(\d+)\s*-\s*(\d+)$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? { min: n, max: n } : null;
}

/** A whole-number cell such as Sets. */
export function parseCount(raw: string | undefined): number | null {
  const n = Number((raw ?? "").trim());
  return (raw ?? "").trim() !== "" && Number.isInteger(n) && n > 0 ? n : null;
}

/** A distance cell in yards → number of yards, or null. */
export function parseNumber(raw: string | undefined): number | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** A time cell: "30 sec", "45 sec", ":20", "3:00", "5:00", "20" → seconds. Anything else → null. */
export function parseDurationSeconds(raw: string | undefined): number | null {
  const v = (raw ?? "").trim().toLowerCase();
  if (!v) return null;
  let m = v.match(/^(\d+)\s*(?:s|sec|secs|seconds)$/);
  if (m) return Number(m[1]);
  m = v.match(/^(\d+)\s*(?:m|min|mins|minutes)$/);
  if (m) return Number(m[1]) * 60;
  m = v.match(/^(\d*):(\d{2})$/);
  if (m) return Number(m[1] || 0) * 60 + Number(m[2]);
  m = v.match(/^(\d+)$/);
  if (m) return Number(m[1]);
  return null;
}

/**
 * "8/15/2026 13:14:39", "8/10/2026" or "4/18/2026 0:00:00".
 * Returns the calendar date and, when a real time was recorded, an ISO timestamp
 * in the given fixed UTC offset (e.g. "-07:00" for Arizona, which has no DST).
 */
export function parseTimestamp(
  raw: string,
  utcOffset: string,
): { date: string; at: string | null } | null {
  const m = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m) return null;
  const [, mo, d, y, h, mi, s] = m;
  const date = `${y}-${mo!.padStart(2, "0")}-${d!.padStart(2, "0")}`;
  const hasTime = h !== undefined && !(Number(h) === 0 && Number(mi) === 0 && Number(s ?? 0) === 0);
  if (!hasTime) return { date, at: null };
  const at = `${date}T${h!.padStart(2, "0")}:${mi}:${(s ?? "00").padStart(2, "0")}${utcOffset}`;
  return { date, at };
}

/** "5:30 AM" → "05:30:00". */
export function parseClockTime(raw: string | undefined): string | null {
  const m = (raw ?? "").trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3]!.toUpperCase() === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${m[2]}:00`;
}

/** Rating "5+" → 6 (schema convention), "1".."5" → number, else null. */
export function parseRating(raw: string | undefined): number | null {
  const v = (raw ?? "").trim();
  if (v === "5+") return 6;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
}

/** Round to the nearest 2.5 lb, the smallest plate step. */
const roundToPlate = (lb: number) => Math.round(lb / 2.5) * 2.5;

/** Spread `count` values evenly from start to end (inclusive). */
function spread(start: number, end: number, count: number): number[] {
  if (count <= 1) return [start];
  return Array.from({ length: count }, (_, i) => start + ((end - start) * i) / (count - 1));
}

export interface ExpandedSet {
  setNumber: number;
  side: "both" | "left" | "right";
  tag: "working" | "drop";
  reps: number | null;
  weightLb: number | null;
}

/**
 * Turns one spreadsheet row ("5 sets, 6-10 reps, 95-65 lb") into individual sets.
 *
 * - A weight range is a drop set: weights step evenly from start to end (rounded to
 *   2.5 lb) and reps step from the low end to the high end of the rep range.
 * - A split weight ("35/32.5") is left/right: each set becomes two rows.
 * - A rep range without a weight range uses the low end (the conservative reading).
 */
export function expandSets(
  sets: number,
  reps: RepsCell,
  weight: WeightCell,
  startNumber = 1,
): ExpandedSet[] {
  const out: ExpandedSet[] = [];
  if (weight?.kind === "range") {
    const weights = spread(weight.startLb, weight.endLb, sets).map(roundToPlate);
    const repList = reps ? spread(reps.min, reps.max, sets).map(Math.round) : weights.map(() => null);
    weights.forEach((w, i) =>
      out.push({
        setNumber: startNumber + i,
        side: "both",
        tag: i === 0 ? "working" : "drop",
        reps: repList[i] ?? null,
        weightLb: w,
      }),
    );
    return out;
  }
  for (let i = 0; i < sets; i++) {
    const n = startNumber + i;
    const r = reps ? reps.min : null;
    if (weight?.kind === "split") {
      out.push({ setNumber: n, side: "left", tag: "working", reps: r, weightLb: weight.leftLb });
      out.push({ setNumber: n, side: "right", tag: "working", reps: r, weightLb: weight.rightLb });
    } else {
      out.push({ setNumber: n, side: "both", tag: "working", reps: r, weightLb: weight?.lb ?? null });
    }
  }
  return out;
}
