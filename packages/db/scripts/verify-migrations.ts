/**
 * Applies every migration to a fresh in-memory Postgres (PGlite) and runs a smoke
 * test through the core flow: plan a workout, schedule it, log a session set by set.
 *
 * Uses only made-up sample data (ADR 0006). Run with `npm run db:verify`.
 */
import { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import assert from "node:assert/strict";
import * as s from "../src/schema/index";

const LB = 0.45359237;
const lb = (pounds: number) => (pounds * LB).toFixed(3);

async function expectRejected(label: string, run: () => Promise<unknown>) {
  try {
    await run();
  } catch {
    console.log(`  ✓ rejects ${label}`);
    return;
  }
  throw new Error(`Expected the database to reject: ${label}`);
}

async function main() {
  const client = new PGlite();
  const db = drizzle({ client, schema: s, casing: "snake_case" });

  await migrate(db, { migrationsFolder: new URL("../migrations", import.meta.url).pathname });
  const { rows } = await client.query<{ count: number }>(
    "select count(*)::int as count from information_schema.tables where table_schema = 'public'",
  );
  console.log(`✓ migrations applied: ${rows[0]?.count} tables`);

  // ── Accounts and a team ───────────────────────────────────────────────────
  const [alex] = await db
    .insert(s.users)
    .values({ email: "alex@example.com", displayName: "Alex Sample", primaryGoal: "functional strength" })
    .returning();
  const [sam] = await db.insert(s.users).values({ email: "sam@example.com", displayName: "Sam Sample" }).returning();
  assert(alex && sam);
  const [team] = await db.insert(s.teams).values({ name: "Home Gym", ownerUserId: alex.id }).returning();
  assert(team);
  await db.insert(s.teamMembers).values([
    { teamId: team.id, userId: alex.id, role: "owner", visibility: "full" },
    { teamId: team.id, userId: sam.id },
  ]);
  await expectRejected("duplicate email (case-insensitive)", () =>
    db.insert(s.users).values({ email: "ALEX@example.com", displayName: "Dup" }),
  );

  // ── Library ───────────────────────────────────────────────────────────────
  const [carry] = await db.insert(s.exerciseCategories).values({ name: "Carry / Functional" }).returning();
  const [farmer, row] = await db
    .insert(s.exercises)
    .values([
      {
        name: "Farmer Carry",
        slug: "farmer-carry",
        categoryId: carry?.id,
        movementPattern: "carry",
        tracksReps: false,
        tracksDistance: true,
      },
      { name: "Dumbbell Row 1-Arm", slug: "dumbbell-row-1-arm", movementPattern: "pull", isUnilateral: true },
    ])
    .returning();
  assert(farmer && row);
  await db.insert(s.exerciseAliases).values({ exerciseId: row.id, alias: "1-Arm Dumbbell Row" });
  await db.insert(s.userExercisePrefs).values({ userId: alex.id, exerciseId: farmer.id, rating: 6, status: "priority" });
  await expectRejected("an exercise that tracks nothing", () =>
    db.insert(s.exercises).values({
      name: "Nothing",
      slug: "nothing",
      tracksReps: false,
      tracksWeight: false,
    }),
  );
  await expectRejected("a duplicate library slug", () =>
    db.insert(s.exercises).values({ name: "Farmer Carry again", slug: "farmer-carry" }),
  );
  // A user's custom exercise may reuse a library slug.
  await db.insert(s.exercises).values({ ownerUserId: alex.id, name: "My Farmer Carry", slug: "farmer-carry" });
  await expectRejected("a rating above 5+", () =>
    db.insert(s.userExercisePrefs).values({ userId: sam.id, exerciseId: farmer.id, rating: 7 }),
  );

  // ── Plan: workout → week template → program → calendar ───────────────────
  const [carryDay] = await db.insert(s.workouts).values({ ownerUserId: alex.id, name: "Carry Day" }).returning();
  assert(carryDay);
  const [block] = await db
    .insert(s.workoutBlocks)
    .values({ workoutId: carryDay.id, position: 0, blockType: "superset", name: "Superset A", rounds: 3 })
    .returning();
  assert(block);
  const [slot] = await db
    .insert(s.workoutItems)
    .values({
      blockId: block.id,
      exerciseId: farmer.id,
      position: 0,
      targetSets: 4,
      targetWeightKg: lb(95),
      targetDistanceM: (30 * 0.9144).toFixed(2),
    })
    .returning();
  assert(slot);
  await expectRejected("a rep range with max below min", () =>
    db.insert(s.workoutItems).values({
      blockId: block.id,
      exerciseId: row.id,
      position: 1,
      targetRepsMin: 10,
      targetRepsMax: 6,
    }),
  );

  const [weekA] = await db.insert(s.weekTemplates).values({ ownerUserId: alex.id, name: "Week A" }).returning();
  assert(weekA);
  await db.insert(s.weekTemplateDays).values([
    { weekTemplateId: weekA.id, dayOfWeek: 6, workoutId: carryDay.id },
    { weekTemplateId: weekA.id, dayOfWeek: 7, workoutId: null, label: "Rest" },
  ]);
  await expectRejected("weekday 8", () =>
    db.insert(s.weekTemplateDays).values({ weekTemplateId: weekA.id, dayOfWeek: 8 }),
  );
  const [program] = await db
    .insert(s.programs)
    .values({ userId: alex.id, name: "Six weeks", startDate: "2027-01-04", status: "active" })
    .returning();
  assert(program);
  await db.insert(s.programWeeks).values({ programId: program.id, weekIndex: 0, weekTemplateId: weekA.id });
  const [scheduled] = await db
    .insert(s.scheduledWorkouts)
    .values({
      userId: alex.id,
      programId: program.id,
      workoutId: carryDay.id,
      scheduledDate: "2027-01-09",
      originalDate: "2027-01-09",
    })
    .returning();
  assert(scheduled);

  // "Just this day": a one-off fork that keeps lineage.
  const [oneOff] = await db
    .insert(s.workouts)
    .values({ ownerUserId: alex.id, name: "Carry Day (Jan 9)", kind: "one_off", parentWorkoutId: carryDay.id })
    .returning();
  assert(oneOff?.parentWorkoutId === carryDay.id);

  // ── Session: logged set by set, including an ad-hoc unilateral exercise ───
  const [session] = await db
    .insert(s.workoutSessions)
    .values({
      userId: alex.id,
      clientId: "device-123",
      scheduledWorkoutId: scheduled.id,
      workoutId: carryDay.id,
      name: carryDay.name,
      planSnapshot: { workout: carryDay.name, blocks: [{ name: "Superset A", items: [slot] }] },
      performedOn: "2027-01-09",
      startedAt: new Date(),
    })
    .returning();
  assert(session);
  await expectRejected("a duplicate offline client id (sync replay)", () =>
    db.insert(s.workoutSessions).values({
      userId: alex.id,
      clientId: "device-123",
      name: "dup",
      performedOn: "2027-01-09",
    }),
  );

  const [planned, adHoc] = await db
    .insert(s.sessionExercises)
    .values([
      { sessionId: session.id, exerciseId: farmer.id, workoutItemId: slot.id, position: 0, targetSets: 4 },
      { sessionId: session.id, exerciseId: row.id, workoutItemId: null, position: 1 },
    ])
    .returning();
  assert(planned && adHoc);

  await db.insert(s.sessionSets).values([
    { sessionExerciseId: planned.id, setNumber: 1, weightKg: lb(95), distanceM: "27.43" },
    { sessionExerciseId: planned.id, setNumber: 2, weightKg: lb(100), distanceM: "27.43" },
    { sessionExerciseId: planned.id, setNumber: 3, weightKg: lb(110), distanceM: "27.43", tag: "pr_attempt" },
    { sessionExerciseId: adHoc.id, setNumber: 1, side: "left", reps: 10, weightKg: lb(80) },
    { sessionExerciseId: adHoc.id, setNumber: 1, side: "right", reps: 8, weightKg: lb(80) },
  ]);
  await expectRejected("an RPE of 11", () =>
    db.insert(s.sessionSets).values({ sessionExerciseId: planned.id, setNumber: 4, rpe: "11" }),
  );

  const rightSide = await db
    .select()
    .from(s.sessionSets)
    .where(and(eq(s.sessionSets.sessionExerciseId, adHoc.id), eq(s.sessionSets.side, "right")));
  assert.equal(rightSide[0]?.reps, 8);
  assert.equal((Number(rightSide[0]?.weightKg) / LB).toFixed(1), "80.0", "lb round-trip at display precision");

  // ── Notes, insights, AI request ───────────────────────────────────────────
  const [note] = await db
    .insert(s.notes)
    .values({
      userId: alex.id,
      sessionId: session.id,
      sessionExerciseId: adHoc.id,
      exerciseId: row.id,
      body: "Right side lagging. Try 4x8 at 85 next time.",
      source: "voice",
    })
    .returning();
  assert(note);
  await db.insert(s.noteInsights).values({
    noteId: note.id,
    userId: alex.id,
    exerciseId: row.id,
    kind: "intention",
    summary: "4×8 at 85 lb next time",
    details: { sets: 4, reps: 8, weightKg: Number(lb(85)) },
  });
  await db.insert(s.aiRequests).values({ userId: alex.id, task: "session_review", subjectId: session.id });

  // ── Plan edits never reach history (ADR 0003) ─────────────────────────────
  await db.update(s.workouts).set({ name: "Carry Day v2" }).where(eq(s.workouts.id, carryDay.id));
  const [frozen] = await db.select().from(s.workoutSessions).where(eq(s.workoutSessions.id, session.id));
  assert.equal(frozen?.name, "Carry Day");
  assert.deepEqual((frozen?.planSnapshot as { workout: string }).workout, "Carry Day");
  console.log("  ✓ editing a workout leaves the logged session unchanged");

  // ── Deleting a user removes their data ────────────────────────────────────
  await expectRejected("deleting a team owner while the team exists", () =>
    db.delete(s.users).where(eq(s.users.id, alex.id)),
  );
  await db.delete(s.teams).where(eq(s.teams.id, team.id));
  await db.delete(s.users).where(eq(s.users.id, alex.id));
  const leftover = await db.select().from(s.sessionSets);
  assert.equal(leftover.length, 0);
  console.log("  ✓ deleting a user cascades to their sessions and sets");

  await client.close();
  console.log("✓ smoke test passed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
