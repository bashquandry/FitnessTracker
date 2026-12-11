import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { id, timestamps, weightKg } from "./_shared";
import { teams, users } from "./accounts";
import { equipmentKind, jobStatus, recordSource } from "./enums";

/**
 * A piece of equipment a user owns. Weights are stored in kg (ADR 0004);
 * `nominalLabel` keeps the name the user knows, e.g. "45 lb plate".
 *
 * Fixed items (a plate, a sandbag) use `weightKg`. Adjustable items (a cable stack,
 * an adjustable dumbbell) use the min/max/increment range instead.
 */
export const equipmentItems = pgTable(
  "equipment_items",
  {
    id: id(),
    ownerUserId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Optional: share this item with a team (e.g. one home gym). */
    teamId: uuid().references(() => teams.id, { onDelete: "set null" }),
    kind: equipmentKind().notNull(),
    name: text().notNull(),
    nominalLabel: text(),
    weightKg: weightKg(),
    quantity: integer().notNull().default(1),
    minWeightKg: weightKg(),
    maxWeightKg: weightKg(),
    incrementKg: weightKg(),
    /** Practical limits, e.g. "max 4 plates per side on the dumbbell handle". */
    notes: text(),
    source: recordSource().notNull().default("manual"),
    scanId: uuid().references(() => equipmentScans.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    index("equipment_items_owner_idx").on(t.ownerUserId),
    index("equipment_items_team_idx").on(t.teamId),
    check("equipment_items_quantity_check", sql`${t.quantity} > 0`),
  ],
);

/** A photo the AI analyses to draft equipment items (spec §7). */
export const equipmentScans = pgTable(
  "equipment_scans",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    imageUrl: text().notNull(),
    status: jobStatus().notNull().default("pending"),
    /** The AI's draft list before the user confirms it. */
    detected: jsonb(),
    error: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp({ withTimezone: true }),
  },
  (t) => [index("equipment_scans_user_idx").on(t.userId)],
);
