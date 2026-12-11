import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { distanceM, id, seconds, timestamps, weightKg } from "./_shared";
import { users } from "./accounts";
import { sessionStatus, setScheme, setSide, setTag } from "./enums";
import { exercises } from "./exercises";
import { scheduledWorkouts, workoutItems, workouts } from "./planning";

/**
 * One workout as performed. `planSnapshot` freezes the workout as it was when the
 * session started, so later plan edits never change history (ADR 0003).
 *
 * `clientId` lets the offline-first app create sessions on the device and sync them
 * later without duplicates.
 */
export const workoutSessions = pgTable(
  "workout_sessions",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    clientId: text(),
    scheduledWorkoutId: uuid().references(() => scheduledWorkouts.id, { onDelete: "set null" }),
    workoutId: uuid().references(() => workouts.id, { onDelete: "set null" }),
    name: text().notNull(),
    planSnapshot: jsonb(),
    /** The calendar date trained, in the user's timezone. */
    performedOn: date().notNull(),
    startedAt: timestamp({ withTimezone: true }),
    endedAt: timestamp({ withTimezone: true }),
    status: sessionStatus().notNull().default("in_progress"),
    /** "How did it feel?" 1 (rough) to 5 (great). */
    feelingScore: smallint(),
    bodyweightKg: weightKg(),
    ...timestamps,
  },
  (t) => [
    index("workout_sessions_user_date_idx").on(t.userId, t.performedOn),
    uniqueIndex("workout_sessions_client_idx")
      .on(t.userId, t.clientId)
      .where(sql`${t.clientId} is not null`),
    check("workout_sessions_feeling_check", sql`${t.feelingScore} between 1 and 5`),
  ],
);

/**
 * An exercise performed in a session. `workoutItemId` null = added on the day
 * ("+ Add exercise"), attached to no plan. Targets are copied in when it starts.
 */
export const sessionExercises = pgTable(
  "session_exercises",
  {
    id: id(),
    sessionId: uuid()
      .notNull()
      .references(() => workoutSessions.id, { onDelete: "cascade" }),
    exerciseId: uuid()
      .notNull()
      .references(() => exercises.id, { onDelete: "restrict" }),
    workoutItemId: uuid().references(() => workoutItems.id, { onDelete: "set null" }),
    position: integer().notNull(),
    /** Groups exercises performed together, e.g. "Superset A". */
    groupLabel: text(),
    setScheme: setScheme(),
    targetSets: smallint(),
    targetRepsMin: smallint(),
    targetRepsMax: smallint(),
    targetWeightKg: weightKg(),
    targetWeightEndKg: weightKg(),
    targetDistanceM: distanceM(),
    targetTimeSeconds: seconds(),
    startedAt: timestamp({ withTimezone: true }),
    completedAt: timestamp({ withTimezone: true }),
    skipped: boolean().notNull().default(false),
    ...timestamps,
  },
  (t) => [
    index("session_exercises_session_idx").on(t.sessionId),
    index("session_exercises_exercise_idx").on(t.exerciseId),
  ],
);

/**
 * One logged set (ADR 0005). Unilateral sets log one row per side.
 * Only the fields the exercise tracks are filled.
 */
export const sessionSets = pgTable(
  "session_sets",
  {
    id: id(),
    sessionExerciseId: uuid()
      .notNull()
      .references(() => sessionExercises.id, { onDelete: "cascade" }),
    clientId: text(),
    setNumber: smallint().notNull(),
    side: setSide().notNull().default("both"),
    tag: setTag().notNull().default("working"),
    reps: smallint(),
    weightKg: weightKg(),
    distanceM: distanceM(),
    timeSeconds: seconds(),
    /** Optional effort rating, RPE 1–10 in half steps. */
    rpe: numeric({ precision: 3, scale: 1 }),
    /** Set by PR detection when this set beats the user's previous best. */
    isPersonalRecord: boolean().notNull().default(false),
    completedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [
    index("session_sets_exercise_idx").on(t.sessionExerciseId, t.setNumber),
    uniqueIndex("session_sets_client_idx")
      .on(t.sessionExerciseId, t.clientId)
      .where(sql`${t.clientId} is not null`),
    check("session_sets_reps_check", sql`${t.reps} is null or ${t.reps} >= 0`),
    check("session_sets_rpe_check", sql`${t.rpe} is null or ${t.rpe} between 1 and 10`),
  ],
);
