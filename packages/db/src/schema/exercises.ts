import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";
import { users } from "./accounts";
import {
  equipmentKind,
  exerciseStatus,
  mediaKind,
  movementPattern,
  muscleGroup,
  muscleInvolvement,
  reviewStatus,
} from "./enums";

/** Display categories, e.g. "Push (Upper)", "Legs (Hinge)", "Carry / Functional". */
export const exerciseCategories = pgTable("exercise_categories", {
  id: id(),
  name: text().notNull().unique(),
  sortOrder: integer().notNull().default(0),
});

/**
 * An exercise in the library. `ownerUserId` null = shared library (admin-maintained);
 * set = a custom exercise visible only to that user.
 *
 * The `tracks*` flags decide which inputs the logging screen shows (spec §2).
 */
export const exercises = pgTable(
  "exercises",
  {
    id: id(),
    ownerUserId: uuid().references(() => users.id, { onDelete: "cascade" }),
    name: text().notNull(),
    slug: text().notNull(),
    categoryId: uuid().references(() => exerciseCategories.id, { onDelete: "set null" }),
    /** Short purpose, e.g. "Anti-rotation core, unilateral stability". */
    focus: text(),
    description: text(),
    /** Coaching cues shown on the exercise screen. */
    formCues: text(),
    movementPattern: movementPattern().notNull().default("other"),
    isUnilateral: boolean().notNull().default(false),
    tracksReps: boolean().notNull().default(true),
    tracksWeight: boolean().notNull().default(true),
    tracksDistance: boolean().notNull().default(false),
    tracksTime: boolean().notNull().default(false),
    /** Systemic recovery demand, 1 (trivial) to 5 (very taxing). Feeds the schedule check. */
    fatigueCost: smallint().notNull().default(3),
    archivedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    // Slugs are unique within the shared library and within each user's custom exercises.
    uniqueIndex("exercises_library_slug_idx")
      .on(t.slug)
      .where(sql`${t.ownerUserId} is null`),
    uniqueIndex("exercises_owner_slug_idx")
      .on(t.ownerUserId, t.slug)
      .where(sql`${t.ownerUserId} is not null`),
    index("exercises_category_idx").on(t.categoryId),
    check(
      "exercises_tracks_something_check",
      sql`${t.tracksReps} or ${t.tracksWeight} or ${t.tracksDistance} or ${t.tracksTime}`,
    ),
    check("exercises_fatigue_cost_check", sql`${t.fatigueCost} between 1 and 5`),
  ],
);

/** Alternate names and misspellings, used for search and history import. */
export const exerciseAliases = pgTable(
  "exercise_aliases",
  {
    id: id(),
    exerciseId: uuid()
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    alias: text().notNull(),
  },
  (t) => [
    uniqueIndex("exercise_aliases_exercise_alias_idx").on(t.exerciseId, sql`lower(${t.alias})`),
    index("exercise_aliases_lower_idx").on(sql`lower(${t.alias})`),
  ],
);

export const exerciseMuscles = pgTable(
  "exercise_muscles",
  {
    exerciseId: uuid()
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    muscle: muscleGroup().notNull(),
    involvement: muscleInvolvement().notNull().default("primary"),
  },
  (t) => [primaryKey({ columns: [t.exerciseId, t.muscle] })],
);

/** Equipment an exercise needs; used to filter suggestions to what a user owns. */
export const exerciseEquipment = pgTable(
  "exercise_equipment",
  {
    exerciseId: uuid()
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    equipmentKind: equipmentKind().notNull(),
    /** false = optional/alternative equipment. */
    isRequired: boolean().notNull().default(true),
  },
  (t) => [primaryKey({ columns: [t.exerciseId, t.equipmentKind] })],
);

/** Form images and videos. AI-generated media stays `draft` until a person approves it. */
export const exerciseMedia = pgTable(
  "exercise_media",
  {
    id: id(),
    exerciseId: uuid()
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    kind: mediaKind().notNull(),
    url: text().notNull(),
    title: text(),
    creditName: text(),
    creditUrl: text(),
    isAiGenerated: boolean().notNull().default(false),
    status: reviewStatus().notNull().default("draft"),
    sortOrder: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [index("exercise_media_exercise_idx").on(t.exerciseId)],
);

/** A user's personal take on an exercise: rating, status, notes. */
export const userExercisePrefs = pgTable(
  "user_exercise_prefs",
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    exerciseId: uuid()
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    /** 1–5, with 6 meaning "5+" (a favorite). Display maps 6 → "5+". */
    rating: smallint(),
    status: exerciseStatus().notNull().default("active"),
    notes: text(),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.exerciseId] }),
    check("user_exercise_prefs_rating_check", sql`${t.rating} between 1 and 6`),
  ],
);
