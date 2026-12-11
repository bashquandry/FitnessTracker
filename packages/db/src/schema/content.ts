import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { id, timestamps } from "./_shared";
import { users } from "./accounts";
import { postKind, postStatus, shareScope } from "./enums";

/**
 * A post published from the admin app: a tip, a guide (e.g. "Make your own
 * sandbags"), a product recommendation or an announcement (spec §9).
 *
 * `targeting` holds audience rules, e.g. { "ownsEquipment": ["sandbag"] }.
 * Null = everyone.
 */
export const contentPosts = pgTable(
  "content_posts",
  {
    id: id(),
    authorUserId: uuid().references(() => users.id, { onDelete: "set null" }),
    kind: postKind().notNull(),
    status: postStatus().notNull().default("draft"),
    title: text().notNull(),
    slug: text().notNull().unique(),
    bodyMarkdown: text().notNull(),
    heroImageUrl: text(),
    /** When true, the app shows the affiliate disclosure with the post. */
    hasAffiliateLinks: boolean().notNull().default(false),
    sendPush: boolean().notNull().default(false),
    targeting: jsonb(),
    publishedAt: timestamp({ withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("content_posts_published_idx")
      .on(t.publishedAt)
      .where(sql`${t.status} = 'published'`),
  ],
);

export const contentLinks = pgTable(
  "content_links",
  {
    id: id(),
    postId: uuid()
      .notNull()
      .references(() => contentPosts.id, { onDelete: "cascade" }),
    label: text().notNull(),
    url: text().notNull(),
    isAffiliate: boolean().notNull().default(false),
    position: integer().notNull().default(0),
  },
  (t) => [index("content_links_post_idx").on(t.postId)],
);

/** Per-user delivery and engagement for a post. */
export const contentDeliveries = pgTable(
  "content_deliveries",
  {
    postId: uuid()
      .notNull()
      .references(() => contentPosts.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    deliveredAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    seenAt: timestamp({ withTimezone: true }),
    clickedAt: timestamp({ withTimezone: true }),
    dismissedAt: timestamp({ withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.userId] }), index("content_deliveries_user_idx").on(t.userId)],
);

/**
 * A public, revocable link to a user's dashboard or one chart (spec §10).
 * Only a hash of the token is stored. Never created for users under 18.
 */
export const shareLinks = pgTable(
  "share_links",
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    scope: shareScope().notNull(),
    /** For charts: which chart and its settings. */
    config: jsonb(),
    tokenHash: text().notNull().unique(),
    title: text(),
    expiresAt: timestamp({ withTimezone: true }),
    revokedAt: timestamp({ withTimezone: true }),
    viewCount: integer().notNull().default(0),
    ...timestamps,
  },
  (t) => [index("share_links_user_idx").on(t.userId)],
);

/** Product usage events for the admin dashboard (no workout content in `props`). */
export const appEvents = pgTable(
  "app_events",
  {
    id: id(),
    userId: uuid().references(() => users.id, { onDelete: "set null" }),
    name: text().notNull(),
    props: jsonb(),
    occurredAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("app_events_name_time_idx").on(t.name, t.occurredAt)],
);
