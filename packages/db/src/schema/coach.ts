import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { distanceM, id, seconds, timestamps, weightKg } from "./_shared";
import { users } from "./accounts";
import {
  aiTask,
  goalStatus,
  goalType,
  insightStatus,
  jobStatus,
  limitationStatus,
  noteInsightKind,
  noteSource,
  recordSource,
} from "./enums";
import { exercises } from "./exercises";
import { sessionExercises, workoutSessions } from "./sessions";

/** A target for one exercise, or an overall goal when `exerciseId` is null. */
export const goals = pgTable(
  "goals",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    exerciseId: uuid().references(() => exercises.id, { onDelete: "cascade" }),
    goalType: goalType().notNull(),
    title: text(),
    targetSets: integer(),
    targetReps: integer(),
    targetWeightKg: weightKg(),
    targetDistanceM: distanceM(),
    targetTimeSeconds: seconds(),
    startDate: date().notNull(),
    targetDate: date(),
    status: goalStatus().notNull().default("active"),
    notes: text(),
    ...timestamps,
  },
  (t) => [index("goals_user_idx").on(t.userId)],
);

/**
 * Free-text notes, typed or spoken. Private to the author by default, even within a
 * team. Can be attached to a session, an exercise in a session, or neither.
 */
export const notes = pgTable(
  "notes",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionId: uuid().references(() => workoutSessions.id, { onDelete: "cascade" }),
    sessionExerciseId: uuid().references(() => sessionExercises.id, { onDelete: "cascade" }),
    exerciseId: uuid().references(() => exercises.id, { onDelete: "set null" }),
    body: text().notNull(),
    source: noteSource().notNull().default("typed"),
    ...timestamps,
  },
  (t) => [
    index("notes_user_idx").on(t.userId, t.createdAt),
    index("notes_session_idx").on(t.sessionId),
    index("notes_exercise_idx").on(t.userId, t.exerciseId),
  ],
);

/**
 * Structured facts the AI pulls out of a note: an intention ("4×8 at 30 next time"),
 * a pain mention, an equipment limit, a preference or a PR. Intentions resurface the
 * next time the exercise comes up until applied or dismissed.
 */
export const noteInsights = pgTable(
  "note_insights",
  {
    id: id(),
    noteId: uuid()
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    exerciseId: uuid().references(() => exercises.id, { onDelete: "set null" }),
    kind: noteInsightKind().notNull(),
    summary: text().notNull(),
    /** Structured details, e.g. { sets: 4, reps: 8, weightKg: 13.608 }. */
    details: jsonb(),
    status: insightStatus().notNull().default("open"),
    resolvedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("note_insights_open_idx")
      .on(t.userId, t.exerciseId)
      .where(sql`${t.status} = 'open'`),
  ],
);

/** An injury, pain area or limitation the coach must respect (e.g. right shoulder). */
export const limitations = pgTable(
  "limitations",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bodyArea: text().notNull(),
    description: text(),
    /** 1 (minor) to 5 (severe). */
    severity: integer(),
    status: limitationStatus().notNull().default("active"),
    source: recordSource().notNull().default("manual"),
    startedOn: date(),
    resolvedOn: date(),
    ...timestamps,
  },
  (t) => [
    index("limitations_user_idx").on(t.userId),
    check("limitations_severity_check", sql`${t.severity} between 1 and 5`),
  ],
);

/**
 * Every AI call: what it was for, what it returned and what it cost. Drives session
 * reviews, schedule checks and the admin's AI cost dashboard.
 */
export const aiRequests = pgTable(
  "ai_requests",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    task: aiTask().notNull(),
    /** What the request is about, e.g. a session id or a program id. */
    subjectId: uuid(),
    status: jobStatus().notNull().default("pending"),
    model: text(),
    /** The computed numbers handed to the model (the AI interprets; code computes). */
    input: jsonb(),
    /** Readable output shown to the user. */
    outputMarkdown: text(),
    /** Structured output, e.g. proposed target changes. */
    outputData: jsonb(),
    inputTokens: integer(),
    outputTokens: integer(),
    costUsd: numeric({ precision: 10, scale: 6 }),
    error: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    index("ai_requests_user_idx").on(t.userId, t.createdAt),
    index("ai_requests_subject_idx").on(t.subjectId),
  ],
);
