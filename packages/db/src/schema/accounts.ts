import { sql } from "drizzle-orm";
import { check, date, index, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";
import { distanceUnit, systemRole, teamRole, teamVisibility, weightUnit } from "./enums";

/**
 * A person with a login. Authentication itself is handled by the auth provider
 * (decided in Phase 1); `authSubject` links this row to the provider's user id.
 */
export const users = pgTable(
  "users",
  {
    id: id(),
    authSubject: text().unique(),
    email: text().notNull(),
    displayName: text().notNull(),
    /** Used to apply minor protections (spec §1). */
    birthDate: date(),
    timezone: text().notNull().default("UTC"),
    weightUnit: weightUnit().notNull().default("lb"),
    distanceUnit: distanceUnit().notNull().default("yd"),
    /** Free-text training goal, e.g. "functional strength". */
    primaryGoal: text(),
    systemRole: systemRole().notNull().default("user"),
    deletedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("users_email_lower_idx").on(sql`lower(${t.email})`)],
);

/** A group of users who can see each other's progress. */
export const teams = pgTable("teams", {
  id: id(),
  name: text().notNull(),
  ownerUserId: uuid()
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  ...timestamps,
});

export const teamMembers = pgTable(
  "team_members",
  {
    teamId: uuid()
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: teamRole().notNull().default("member"),
    /** What this member lets the team see. Notes stay private regardless (spec §1). */
    visibility: teamVisibility().notNull().default("progress_only"),
    joinedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.teamId, t.userId] }), index("team_members_user_idx").on(t.userId)],
);

export const teamInvites = pgTable(
  "team_invites",
  {
    id: id(),
    teamId: uuid()
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    email: text().notNull(),
    invitedByUserId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Only a hash of the invite token is stored. */
    tokenHash: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    acceptedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("team_invites_team_idx").on(t.teamId),
    check("team_invites_expiry_check", sql`${t.expiresAt} > ${t.createdAt}`),
  ],
);
