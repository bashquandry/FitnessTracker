import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  numeric,
  pgTable,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";
import { users } from "./accounts";

/** A supplement. `ownerUserId` null = shared list; set = a user's own entry. */
export const supplements = pgTable(
  "supplements",
  {
    id: id(),
    ownerUserId: uuid().references(() => users.id, { onDelete: "cascade" }),
    name: text().notNull(),
    /** e.g. "mg", "g", "IU". */
    defaultUnit: text().notNull(),
    description: text(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("supplements_library_name_idx")
      .on(sql`lower(${t.name})`)
      .where(sql`${t.ownerUserId} is null`),
  ],
);

/** One line of a user's daily schedule: what, how much, when. */
export const supplementScheduleItems = pgTable(
  "supplement_schedule_items",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    supplementId: uuid()
      .notNull()
      .references(() => supplements.id, { onDelete: "cascade" }),
    /** e.g. "Morning", "Post-workout", "Bedtime". */
    slotLabel: text().notNull(),
    timeOfDay: time(),
    dose: numeric({ precision: 10, scale: 3 }).notNull(),
    unit: text().notNull(),
    /** ISO weekdays (1–7) it applies to; null = every day. */
    daysOfWeek: smallint().array(),
    sortOrder: smallint().notNull().default(0),
    isActive: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [
    index("supplement_schedule_user_idx").on(t.userId),
    check("supplement_schedule_dose_check", sql`${t.dose} > 0`),
  ],
);

/** A check-off that a dose was taken. */
export const supplementLogs = pgTable(
  "supplement_logs",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    scheduleItemId: uuid().references(() => supplementScheduleItems.id, { onDelete: "set null" }),
    supplementId: uuid()
      .notNull()
      .references(() => supplements.id, { onDelete: "cascade" }),
    takenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    dose: numeric({ precision: 10, scale: 3 }),
    unit: text(),
  },
  (t) => [index("supplement_logs_user_idx").on(t.userId, t.takenAt)],
);
