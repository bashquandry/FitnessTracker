import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  date,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { distanceM, id, seconds, timestamps, weightKg } from "./_shared";
import { users } from "./accounts";
import {
  blockType,
  missedDayPolicy,
  programStatus,
  scheduleSource,
  scheduleStatus,
  setScheme,
  workoutKind,
} from "./enums";
import { exercises } from "./exercises";

/**
 * A reusable workout ("Heavy Chest"). Calendar days point at workouts, so editing one
 * updates every future day that uses it (ADR 0003).
 *
 * - Branching: a fork sets `parentWorkoutId` to the workout it came from.
 * - "Just this day" edits: a `one_off` copy with `parentWorkoutId` set.
 */
export const workouts = pgTable(
  "workouts",
  {
    id: id(),
    ownerUserId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: workoutKind().notNull().default("template"),
    parentWorkoutId: uuid().references((): AnyPgColumn => workouts.id, { onDelete: "set null" }),
    name: text().notNull(),
    /** Optional label like "Chest day"; can be derived when empty. */
    focusLabel: text(),
    description: text(),
    estimatedMinutes: smallint(),
    archivedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("workouts_owner_idx").on(t.ownerUserId),
    index("workouts_parent_idx").on(t.parentWorkoutId),
  ],
);

/** An ordered group inside a workout: one exercise, a superset or a circuit. */
export const workoutBlocks = pgTable(
  "workout_blocks",
  {
    id: id(),
    workoutId: uuid()
      .notNull()
      .references(() => workouts.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    blockType: blockType().notNull().default("single"),
    /** e.g. "Superset A". */
    name: text(),
    /** Circuits and supersets: how many times through. */
    rounds: smallint(),
    restSeconds: seconds(),
  },
  (t) => [uniqueIndex("workout_blocks_position_idx").on(t.workoutId, t.position)],
);

/**
 * A slot: one exercise in a block, with its targets. Targets live here, not on the
 * exercise, so the same exercise can be heavy in one workout and light in another.
 *
 * Ranges: reps 6–10 → repsMin 6, repsMax 10. Drop set 95→65 lb → targetWeightKg (start)
 * and targetWeightEndKg (end).
 */
export const workoutItems = pgTable(
  "workout_items",
  {
    id: id(),
    blockId: uuid()
      .notNull()
      .references(() => workoutBlocks.id, { onDelete: "cascade" }),
    exerciseId: uuid()
      .notNull()
      .references(() => exercises.id, { onDelete: "restrict" }),
    position: integer().notNull(),
    setScheme: setScheme().notNull().default("straight"),
    targetSets: smallint(),
    targetRepsMin: smallint(),
    targetRepsMax: smallint(),
    targetWeightKg: weightKg(),
    targetWeightEndKg: weightKg(),
    targetDistanceM: distanceM(),
    targetTimeSeconds: seconds(),
    restSeconds: seconds(),
    notes: text(),
  },
  (t) => [
    uniqueIndex("workout_items_position_idx").on(t.blockId, t.position),
    index("workout_items_exercise_idx").on(t.exerciseId),
    check(
      "workout_items_rep_range_check",
      sql`${t.targetRepsMax} is null or ${t.targetRepsMin} is null or ${t.targetRepsMax} >= ${t.targetRepsMin}`,
    ),
  ],
);

/** A week pattern ("Week A"): which workout falls on which weekday. */
export const weekTemplates = pgTable(
  "week_templates",
  {
    id: id(),
    ownerUserId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text().notNull(),
    notes: text(),
    archivedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("week_templates_owner_idx").on(t.ownerUserId)],
);

/** One entry in a week template. `workoutId` null = planned rest day. */
export const weekTemplateDays = pgTable(
  "week_template_days",
  {
    id: id(),
    weekTemplateId: uuid()
      .notNull()
      .references(() => weekTemplates.id, { onDelete: "cascade" }),
    /** ISO weekday: 1 = Monday … 7 = Sunday. */
    dayOfWeek: smallint().notNull(),
    /** Order when a day has more than one workout. */
    position: smallint().notNull().default(0),
    workoutId: uuid().references(() => workouts.id, { onDelete: "set null" }),
    label: text(),
  },
  (t) => [
    uniqueIndex("week_template_days_slot_idx").on(t.weekTemplateId, t.dayOfWeek, t.position),
    check("week_template_days_dow_check", sql`${t.dayOfWeek} between 1 and 7`),
  ],
);

/** A sequence of week templates from a start date ("6 weeks: A, B, C, A, B, C"). */
export const programs = pgTable(
  "programs",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text().notNull(),
    startDate: date().notNull(),
    status: programStatus().notNull().default("draft"),
    missedDayPolicy: missedDayPolicy().notNull().default("ask"),
    notes: text(),
    ...timestamps,
  },
  (t) => [index("programs_user_idx").on(t.userId)],
);

export const programWeeks = pgTable(
  "program_weeks",
  {
    id: id(),
    programId: uuid()
      .notNull()
      .references(() => programs.id, { onDelete: "cascade" }),
    /** 0-based week number within the program. */
    weekIndex: smallint().notNull(),
    weekTemplateId: uuid()
      .notNull()
      .references(() => weekTemplates.id, { onDelete: "restrict" }),
  },
  (t) => [uniqueIndex("program_weeks_index_idx").on(t.programId, t.weekIndex)],
);

/**
 * The calendar: one row per planned workout on a date. Generated from a program or
 * added by hand. Points at a workout (live), never copies it.
 *
 * Sliding a missed day shifts `scheduledDate` on later rows; `originalDate` remembers
 * where each one started.
 */
export const scheduledWorkouts = pgTable(
  "scheduled_workouts",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    programId: uuid().references(() => programs.id, { onDelete: "set null" }),
    programWeekId: uuid().references(() => programWeeks.id, { onDelete: "set null" }),
    /** null = rest day. */
    workoutId: uuid().references(() => workouts.id, { onDelete: "set null" }),
    scheduledDate: date().notNull(),
    originalDate: date().notNull(),
    position: smallint().notNull().default(0),
    status: scheduleStatus().notNull().default("planned"),
    source: scheduleSource().notNull().default("program"),
    label: text(),
    ...timestamps,
  },
  (t) => [
    index("scheduled_workouts_user_date_idx").on(t.userId, t.scheduledDate),
    index("scheduled_workouts_program_idx").on(t.programId),
    index("scheduled_workouts_workout_idx").on(t.workoutId),
  ],
);
