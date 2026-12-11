/**
 * Turns the spreadsheet's sheets (as CSV rows) into rows for the database.
 * Pure: no database access. Every id is generated here so rows can reference
 * each other before anything is written.
 */
import { randomUUID } from "node:crypto";
import type * as s from "../../src/schema/index";
import {
  CATEGORY_FIXES,
  canonicalName,
  DEFAULT_TRACKS,
  FATIGUE,
  MISSING_CATEGORY,
  NOT_EXERCISES,
  ALIASES,
  PATTERN_BY_CATEGORY,
  PATTERN_OVERRIDES,
  slugify,
  TRACKS,
  UNILATERAL,
} from "./catalog";
import {
  expandSets,
  lbToKg,
  parseClockTime,
  parseCount,
  parseDurationSeconds,
  parseNumber,
  parseRating,
  parseReps,
  parseTimestamp,
  parseWeight,
  ydToM,
} from "./parse";

type Row = string[];
export interface Sheets {
  exercises: Row[];
  log: Row[];
  schedule: Row[];
  equipment: Row[];
  supplements: Row[];
  progression: Row[];
}

export interface Options {
  email: string;
  displayName: string;
  timezone: string;
  /** Fixed UTC offset for the log's local times, e.g. "-07:00". */
  utcOffset: string;
  /** Used as the start date for goals that have none. */
  today: string;
}

type Insert<T extends { $inferInsert: unknown }> = T["$inferInsert"];

export interface ImportPlan {
  user: Insert<typeof s.users>;
  categories: Insert<typeof s.exerciseCategories>[];
  exercises: Insert<typeof s.exercises>[];
  aliases: Insert<typeof s.exerciseAliases>[];
  prefs: Insert<typeof s.userExercisePrefs>[];
  equipment: Insert<typeof s.equipmentItems>[];
  supplements: Insert<typeof s.supplements>[];
  supplementSchedule: Insert<typeof s.supplementScheduleItems>[];
  goals: Insert<typeof s.goals>[];
  workouts: Insert<typeof s.workouts>[];
  blocks: Insert<typeof s.workoutBlocks>[];
  items: Insert<typeof s.workoutItems>[];
  weekTemplates: Insert<typeof s.weekTemplates>[];
  weekTemplateDays: Insert<typeof s.weekTemplateDays>[];
  sessions: Insert<typeof s.workoutSessions>[];
  sessionExercises: Insert<typeof s.sessionExercises>[];
  sets: Insert<typeof s.sessionSets>[];
  notes: Insert<typeof s.notes>[];
  /** Assumptions made while importing, for the private report. */
  warnings: string[];
}

const WEEKDAYS: Record<string, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  wednsday: 3,
  thursday: 4,
  thrusday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
};
const cell = (r: Row, i: number) => (r[i] ?? "").trim();
const plus = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export function buildImportPlan(sheets: Sheets, opts: Options): ImportPlan {
  const warnings: string[] = [];
  const userId = randomUUID();
  const plan: ImportPlan = {
    user: {
      id: userId,
      email: opts.email,
      displayName: opts.displayName,
      timezone: opts.timezone,
      weightUnit: "lb",
      distanceUnit: "yd",
      primaryGoal: "Functional strength",
    },
    categories: [],
    exercises: [],
    aliases: [],
    prefs: [],
    equipment: [],
    supplements: [],
    supplementSchedule: [],
    goals: [],
    workouts: [],
    blocks: [],
    items: [],
    weekTemplates: [],
    weekTemplateDays: [],
    sessions: [],
    sessionExercises: [],
    sets: [],
    notes: [],
    warnings,
  };

  // ── Exercise library and preferences (Exercises sheet) ─────────────────────
  const categoryIds = new Map<string, string>();
  const categoryId = (name: string) => {
    const fixed = CATEGORY_FIXES[name] ?? name;
    let id = categoryIds.get(fixed);
    if (!id) {
      id = randomUUID();
      categoryIds.set(fixed, id);
      plan.categories.push({ id, name: fixed, sortOrder: categoryIds.size });
    }
    return { id, name: fixed };
  };

  const exerciseIds = new Map<string, string>();
  const tracksOf = (name: string) => TRACKS[name] ?? DEFAULT_TRACKS;

  const [, ...exerciseRows] = sheets.exercises;
  const sheetNames = new Set(exerciseRows.map((r) => cell(r, 0)));
  for (const r of exerciseRows) {
    const rawName = cell(r, 0);
    if (!rawName || NOT_EXERCISES.has(rawName)) continue;
    // A misspelled duplicate of a row that also exists correctly spelled: becomes an alias below.
    const aliasOf = ALIASES[rawName];
    if (aliasOf && sheetNames.has(aliasOf)) continue;
    const name = canonicalName(rawName);
    const rawCategory = cell(r, 1) || MISSING_CATEGORY[name];
    const category = rawCategory ? categoryId(rawCategory) : null;
    const tracks = tracksOf(name);
    const id = randomUUID();
    exerciseIds.set(name, id);
    plan.exercises.push({
      id,
      name,
      slug: slugify(name),
      categoryId: category?.id,
      focus: cell(r, 2) || null,
      movementPattern: PATTERN_OVERRIDES[name] ?? (category ? PATTERN_BY_CATEGORY[category.name] : undefined) ?? "other",
      isUnilateral: UNILATERAL.has(name),
      tracksReps: tracks.reps,
      tracksWeight: tracks.weight,
      tracksDistance: tracks.distance,
      tracksTime: tracks.time,
      fatigueCost: FATIGUE[name] ?? 3,
    });
    const status = cell(r, 3).toLowerCase();
    plan.prefs.push({
      userId,
      exerciseId: id,
      rating: parseRating(cell(r, 5)),
      status: status === "exclude" ? "excluded" : (["priority", "optional", "daily"].includes(status) ? status : "active") as
        | "priority"
        | "optional"
        | "daily"
        | "active",
    });
  }
  for (const [alias, target] of Object.entries(ALIASES)) {
    const exerciseId = exerciseIds.get(target);
    if (exerciseId) plan.aliases.push({ exerciseId, alias });
  }

  const missing = new Set<string>();
  const exerciseFor = (raw: string) => {
    const name = canonicalName(raw);
    const id = exerciseIds.get(name);
    if (!id) missing.add(name);
    return { name, id: id ?? "", tracks: tracksOf(name) };
  };

  // ── Equipment ──────────────────────────────────────────────────────────────
  const counts = new Map<string, { name: string; lb: number | null; qty: number }>();
  for (const r of sheets.equipment.slice(1)) {
    const name = cell(r, 0);
    if (!name) continue;
    const lb = parseNumber(cell(r, 1));
    const key = `${name}|${lb}`;
    const entry = counts.get(key) ?? { name, lb, qty: 0 };
    entry.qty += 1;
    counts.set(key, entry);
  }
  for (const { name, lb, qty } of counts.values()) {
    const n = name.toLowerCase();
    const kind = n.startsWith("bar")
      ? "barbell"
      : n.startsWith("dumbell") || n.startsWith("dumbbell")
        ? "dumbbell_handle"
        : n.startsWith("weight plate")
          ? "plate"
          : n.startsWith("curl bar")
            ? "ez_bar"
            : n.startsWith("sandbag")
              ? "sandbag"
              : n.includes("bucket")
                ? "odd_object"
                : "other";
    const label =
      kind === "plate"
        ? `${lb} lb plate`
        : kind === "sandbag"
          ? `${lb} lb sandbag`
          : name.replace("Dumbell", "Dumbbell handle");
    plan.equipment.push({
      ownerUserId: userId,
      kind,
      name: label,
      nominalLabel: lb ? `${lb} lb` : null,
      weightKg: lb ? lbToKg(lb) : null,
      quantity: qty,
      source: "import",
    });
  }

  // ── Supplements ────────────────────────────────────────────────────────────
  const [supHeader = [], supUnits = [], ...supRows] = sheets.supplements;
  const supColumns: { index: number; id: string; unit: string }[] = [];
  for (let i = 2; i < supHeader.length; i++) {
    const name = cell(supHeader, i);
    if (!name || name.startsWith("Total")) break;
    const unit = cell(supUnits, i);
    const id = randomUUID();
    supColumns.push({ index: i, id, unit });
    plan.supplements.push({ id, name, defaultUnit: unit });
  }
  supRows.forEach((r, order) => {
    const slot = cell(r, 0);
    const time = parseClockTime(cell(r, 1));
    if (!slot || !time) return;
    for (const col of supColumns) {
      const dose = parseNumber(cell(r, col.index));
      if (!dose) continue;
      plan.supplementSchedule.push({
        userId,
        supplementId: col.id,
        slotLabel: slot,
        timeOfDay: time,
        dose: String(dose),
        unit: col.unit,
        sortOrder: order,
      });
    }
  });

  // ── Goals (Progression sheet) ──────────────────────────────────────────────
  const goalTypes: Record<string, "maintain_strength" | "build_strength" | "build_endurance" | "strength_endurance"> = {
    "maintain strength": "maintain_strength",
    "build strength": "build_strength",
    "build endurance": "build_endurance",
    "strength & endurance": "strength_endurance",
  };
  for (const r of sheets.progression.slice(1)) {
    if (!cell(r, 0)) continue;
    const ex = exerciseFor(cell(r, 0));
    const weeks = parseCount(cell(r, 7));
    warnings.push(`Goal for ${ex.name}: no start date in the sheet; using ${opts.today}.`);
    plan.goals.push({
      userId,
      exerciseId: ex.id,
      goalType: goalTypes[cell(r, 1).toLowerCase()] ?? "other",
      targetSets: parseCount(cell(r, 2)),
      targetReps: parseCount(cell(r, 3)),
      targetWeightKg: parseNumber(cell(r, 4)) ? lbToKg(parseNumber(cell(r, 4))!) : null,
      targetDistanceM: parseNumber(cell(r, 5)) ? ydToM(parseNumber(cell(r, 5))!) : null,
      startDate: opts.today,
      targetDate: weeks ? plus(opts.today, weeks * 7) : null,
    });
  }

  // ── Schedule sheet → workouts + one week template ──────────────────────────
  const weekId = randomUUID();
  plan.weekTemplates.push({ id: weekId, ownerUserId: userId, name: "Spreadsheet week", notes: "Imported from the original spreadsheet schedule." });
  let currentDay: number | null = null;
  let currentWorkout: { id: string; blocks: number } | null = null;
  for (const r of sheets.schedule.slice(1)) {
    const first = cell(r, 0);
    if (!first || first === "~") continue;
    const weekday = WEEKDAYS[first.toLowerCase()];
    if (weekday) {
      currentDay = weekday;
      currentWorkout = null;
      continue;
    }
    if (currentDay === null) continue;
    if (first === "Rest") {
      if (!currentWorkout) plan.weekTemplateDays.push({ weekTemplateId: weekId, dayOfWeek: currentDay, workoutId: null, label: "Rest" });
      continue;
    }
    if (!currentWorkout) {
      const dayName = Object.keys(WEEKDAYS).find((k) => WEEKDAYS[k] === currentDay && !k.includes("wedns") && !k.includes("thrus"))!;
      currentWorkout = { id: randomUUID(), blocks: 0 };
      const title = dayName[0]!.toUpperCase() + dayName.slice(1);
      plan.workouts.push({ id: currentWorkout.id, ownerUserId: userId, name: title, focusLabel: null });
      plan.weekTemplateDays.push({ weekTemplateId: weekId, dayOfWeek: currentDay, workoutId: currentWorkout.id });
    }
    const ex = exerciseFor(first);
    const reps = parseReps(cell(r, 2));
    const weight = parseWeight(cell(r, 3));
    const dist = parseNumber(cell(r, 4));
    const blockId = randomUUID();
    plan.blocks.push({ id: blockId, workoutId: currentWorkout.id, position: currentWorkout.blocks++ });
    plan.items.push({
      blockId,
      exerciseId: ex.id,
      position: 0,
      setScheme: weight?.kind === "range" ? "drop" : "straight",
      targetSets: parseCount(cell(r, 1)),
      targetRepsMin: ex.tracks.reps ? (reps?.min ?? null) : null,
      targetRepsMax: ex.tracks.reps ? (reps?.max ?? null) : null,
      targetWeightKg:
        weight?.kind === "single" ? lbToKg(weight.lb) : weight?.kind === "range" ? lbToKg(weight.startLb) : null,
      targetWeightEndKg: weight?.kind === "range" ? lbToKg(weight.endLb) : null,
      targetDistanceM: dist ? ydToM(dist) : null,
    });
  }

  // ── Log → sessions, exercises, sets, notes ─────────────────────────────────
  const logRows = sheets.log
    .slice(1)
    .map((r, sheetIndex) => ({ r, sheetIndex, ts: parseTimestamp(cell(r, 0), opts.utcOffset) }))
    .filter((x) => x.ts !== null)
    // The sheet is newest-first; replay it oldest-first.
    .reverse();

  const sessions = new Map<string, { id: string; exercises: Map<string, { id: string; nextSet: number; drop: boolean }>; times: string[] }>();
  let skippedRest = 0;
  for (const { r, ts } of logRows) {
    const { date, at } = ts!;
    const rawName = cell(r, 2);
    if (!rawName) continue;
    if (rawName === "Rest") {
      skippedRest++;
      continue;
    }
    const ex = exerciseFor(rawName);

    let session = sessions.get(date);
    if (!session) {
      session = { id: randomUUID(), exercises: new Map(), times: [] };
      sessions.set(date, session);
      const day = cell(r, 1);
      const dayName = WEEKDAYS[day.toLowerCase()] ? day : "";
      plan.sessions.push({
        id: session.id,
        userId,
        name: dayName ? `${dayName} workout` : "Workout",
        performedOn: date,
        status: "completed",
      });
    }
    if (at) session.times.push(at);

    let se = session.exercises.get(ex.name);
    if (!se) {
      se = { id: randomUUID(), nextSet: 1, drop: false };
      session.exercises.set(ex.name, se);
      plan.sessionExercises.push({
        id: se.id,
        sessionId: session.id,
        exerciseId: ex.id,
        position: session.exercises.size - 1,
        startedAt: at ? new Date(at) : null,
        completedAt: at ? new Date(at) : null,
      });
    }

    const where = `${date} ${ex.name}`;
    let setCount = parseCount(cell(r, 3));
    if (!setCount) {
      setCount = 1;
      warnings.push(`${where}: no set count; imported as 1 set.`);
    }
    const weight = parseWeight(cell(r, 5));
    if (cell(r, 5) && weight === null && cell(r, 5) !== "0") warnings.push(`${where}: unreadable weight "${cell(r, 5)}"; left blank.`);
    if (weight?.kind === "range") se.drop = true;
    const dist = parseNumber(cell(r, 6));
    const time = parseDurationSeconds(cell(r, 7));
    if (cell(r, 7) && time === null) warnings.push(`${where}: unreadable time "${cell(r, 7)}"; left blank.`);
    const reps = ex.tracks.reps ? parseReps(cell(r, 4)) : null;
    if (ex.tracks.reps && cell(r, 4).includes("-") && weight?.kind !== "range")
      warnings.push(`${where}: rep range "${cell(r, 4)}" without a weight range; used the low end.`);

    const completedAt = new Date(at ?? `${date}T12:00:00${opts.utcOffset}`);
    for (const set of expandSets(setCount, reps, weight, se.nextSet)) {
      plan.sets.push({
        sessionExerciseId: se.id,
        setNumber: set.setNumber,
        side: set.side,
        tag: set.tag,
        reps: set.reps,
        weightKg: set.weightLb ? lbToKg(set.weightLb) : null,
        distanceM: dist ? ydToM(dist) : null,
        timeSeconds: time,
        completedAt,
      });
    }
    se.nextSet += setCount;

    const note = cell(r, 8);
    if (note) {
      plan.notes.push({
        userId,
        sessionId: session.id,
        sessionExerciseId: se.id,
        exerciseId: ex.id,
        body: note,
        source: "import",
        createdAt: completedAt,
        updatedAt: completedAt,
      });
    }
  }

  // Session start/end times and drop-set flags.
  for (const sess of plan.sessions) {
    const info = [...sessions.values()].find((x) => x.id === sess.id)!;
    const times = info.times.map((t) => new Date(t).getTime()).sort((a, b) => a - b);
    if (times.length) {
      sess.startedAt = new Date(times[0]!);
      sess.endedAt = new Date(times[times.length - 1]!);
    }
  }
  const dropIds = new Set([...sessions.values()].flatMap((x) => [...x.exercises.values()].filter((e) => e.drop).map((e) => e.id)));
  for (const se of plan.sessionExercises) if (dropIds.has(se.id!)) se.setScheme = "drop";

  if (skippedRest) warnings.push(`Skipped ${skippedRest} "Rest" log row(s); rest days are not sessions.`);
  if (missing.size) throw new Error(`Exercises used but not in the Exercises sheet: ${[...missing].join(", ")}`);
  return plan;
}
