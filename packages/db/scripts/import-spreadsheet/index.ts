/**
 * Imports the original training spreadsheet into the database.
 *
 *   npm run import:sheets -w @fitnesstracker/db -- \
 *     --dir ../../data/private/sheets --email you@example.com --name "Your Name" [--dry-run]
 *
 * Reads one CSV per sheet (Exercises.csv, Log.csv, Schedule.csv, Equipment.csv,
 * Suppliments.csv, Progression.csv) from a folder under data/private/, which git
 * ignores (ADR 0006).
 *
 * --dry-run imports into a throwaway in-memory Postgres and prints the result.
 * Otherwise it writes to DATABASE_URL in a single transaction: all or nothing.
 */
import { PGlite } from "@electric-sql/pglite";
import { parse } from "csv-parse/sync";
import { eq, isNull, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import postgres from "postgres";
import * as s from "../../src/schema/index";
import { buildImportPlan, type ImportPlan, type Sheets } from "./build";

type Db = PgDatabase<PgQueryResultHKT, typeof s>;

const { values: args } = parseArgs({
  options: {
    dir: { type: "string", default: "../../data/private/sheets" },
    email: { type: "string" },
    name: { type: "string" },
    timezone: { type: "string", default: "America/Phoenix" },
    "utc-offset": { type: "string", default: "-07:00" },
    report: { type: "string", default: "../../data/private/import-report.md" },
    "dry-run": { type: "boolean", default: false },
  },
});

function readSheet(file: string): string[][] {
  const text = readFileSync(join(args.dir!, file), "utf8");
  return parse(text, { relax_column_count: true, skip_empty_lines: false });
}

async function chunked<T>(rows: T[], insert: (batch: T[]) => Promise<unknown>, size = 500) {
  for (let i = 0; i < rows.length; i += size) await insert(rows.slice(i, i + size));
}

/** Reuse library rows (categories, exercises, supplements) that already exist. */
async function reuseExisting(db: Db, plan: ImportPlan) {
  const remap = new Map<string, string>();

  const cats = await db.select().from(s.exerciseCategories);
  for (const c of plan.categories) {
    const found = cats.find((x) => x.name === c.name);
    if (found) remap.set(c.id!, found.id);
  }
  const lib = await db.select().from(s.exercises).where(isNull(s.exercises.ownerUserId));
  for (const e of plan.exercises) {
    const found = lib.find((x) => x.slug === e.slug);
    if (found) remap.set(e.id!, found.id);
  }
  const sups = await db.select().from(s.supplements).where(isNull(s.supplements.ownerUserId));
  for (const x of plan.supplements) {
    const found = sups.find((y) => y.name.toLowerCase() === x.name.toLowerCase());
    if (found) remap.set(x.id!, found.id);
  }

  const r = <T extends string | null | undefined>(id: T) => (id && remap.has(id) ? remap.get(id)! : id) as T;
  plan.categories = plan.categories.filter((c) => !remap.has(c.id!));
  plan.exercises = plan.exercises.filter((e) => !remap.has(e.id!)).map((e) => ({ ...e, categoryId: r(e.categoryId) }));
  plan.supplements = plan.supplements.filter((x) => !remap.has(x.id!));
  for (const list of [plan.aliases, plan.prefs, plan.goals, plan.items, plan.sessionExercises, plan.notes])
    for (const row of list as { exerciseId?: string | null }[]) row.exerciseId = r(row.exerciseId);
  for (const row of plan.supplementSchedule) row.supplementId = r(row.supplementId);
  return remap.size;
}

async function write(db: Db, plan: ImportPlan) {
  await db.transaction(async (tx) => {
    const existing = await tx.select().from(s.users).where(eq(sql`lower(${s.users.email})`, plan.user.email.toLowerCase()));
    if (existing.length) throw new Error(`A user with ${plan.user.email} already exists; nothing was imported.`);

    const reused = await reuseExisting(tx as unknown as Db, plan);
    if (reused) console.log(`  reusing ${reused} existing library rows`);

    await tx.insert(s.users).values(plan.user);
    if (plan.categories.length) await tx.insert(s.exerciseCategories).values(plan.categories);
    if (plan.exercises.length) await tx.insert(s.exercises).values(plan.exercises);
    if (plan.aliases.length) await tx.insert(s.exerciseAliases).values(plan.aliases).onConflictDoNothing();
    await tx.insert(s.userExercisePrefs).values(plan.prefs);
    await tx.insert(s.equipmentItems).values(plan.equipment);
    if (plan.supplements.length) await tx.insert(s.supplements).values(plan.supplements);
    await tx.insert(s.supplementScheduleItems).values(plan.supplementSchedule);
    if (plan.goals.length) await tx.insert(s.goals).values(plan.goals);
    await tx.insert(s.workouts).values(plan.workouts);
    await tx.insert(s.workoutBlocks).values(plan.blocks);
    await tx.insert(s.workoutItems).values(plan.items);
    await tx.insert(s.weekTemplates).values(plan.weekTemplates);
    await tx.insert(s.weekTemplateDays).values(plan.weekTemplateDays);
    await chunked(plan.sessions, (b) => tx.insert(s.workoutSessions).values(b));
    await chunked(plan.sessionExercises, (b) => tx.insert(s.sessionExercises).values(b));
    await chunked(plan.sets, (b) => tx.insert(s.sessionSets).values(b));
    await chunked(plan.notes, (b) => tx.insert(s.notes).values(b));
  });
}

function summary(plan: ImportPlan) {
  const lines = [
    ["exercises (library)", plan.exercises.length],
    ["exercise aliases", plan.aliases.length],
    ["exercise ratings/status", plan.prefs.length],
    ["equipment items", plan.equipment.length],
    ["supplement schedule lines", plan.supplementSchedule.length],
    ["goals", plan.goals.length],
    ["workouts (from Schedule)", plan.workouts.length],
    ["workout sessions", plan.sessions.length],
    ["session exercises", plan.sessionExercises.length],
    ["logged sets", plan.sets.length],
    ["notes", plan.notes.length],
  ] as const;
  return lines.map(([k, v]) => `| ${k} | ${v} |`).join("\n");
}

async function main() {
  if (!args.email || !args.name) throw new Error("--email and --name are required.");
  const sheets: Sheets = {
    exercises: readSheet("Exercises.csv"),
    log: readSheet("Log.csv"),
    schedule: readSheet("Schedule.csv"),
    equipment: readSheet("Equipment.csv"),
    supplements: readSheet("Suppliments.csv"),
    progression: readSheet("Progression.csv"),
  };
  const plan = buildImportPlan(sheets, {
    email: args.email,
    displayName: args.name,
    timezone: args.timezone!,
    utcOffset: args["utc-offset"]!,
    // Today's date in the user's timezone (en-CA formats as YYYY-MM-DD).
    today: new Intl.DateTimeFormat("en-CA", { timeZone: args.timezone }).format(new Date()),
  });

  const report = [
    "# Spreadsheet import report (private, never commit)",
    "",
    `Run ${new Date().toISOString()}${args["dry-run"] ? " (dry run)" : ""}`,
    "",
    "| Imported | Count |",
    "| --- | --- |",
    summary(plan),
    "",
    "## Assumptions",
    "",
    ...plan.warnings.map((w) => `- ${w}`),
  ].join("\n");
  writeFileSync(args.report!, report + "\n");
  console.log(summary(plan));
  console.log(`${plan.warnings.length} assumptions written to ${args.report}`);

  if (args["dry-run"]) {
    const client = new PGlite();
    const db = drizzlePglite({ client, schema: s, casing: "snake_case" });
    await migrate(db, { migrationsFolder: new URL("../../migrations", import.meta.url).pathname });
    await write(db as unknown as Db, plan);
    console.log("✓ dry run: import succeeded against a fresh in-memory database");
    await client.close();
    return;
  }

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const client = postgres(url, { max: 1 });
  const db = drizzlePostgres({ client, schema: s, casing: "snake_case" });
  await write(db as unknown as Db, plan);
  await client.end();
  console.log("✓ import committed");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
