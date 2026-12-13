import assert from "node:assert/strict";
import { test } from "node:test";
import {
  expandSets,
  lbToKg,
  parseClockTime,
  parseDurationSeconds,
  parseRating,
  parseReps,
  parseTimestamp,
  parseWeight,
} from "./parse";

test("weights: single, drop range, left/right split, empty", () => {
  assert.deepEqual(parseWeight("60"), { kind: "single", lb: 60 });
  assert.deepEqual(parseWeight("85-65"), { kind: "range", startLb: 85, endLb: 65 });
  assert.deepEqual(parseWeight("35/32.5"), { kind: "split", leftLb: 35, rightLb: 32.5 });
  assert.equal(parseWeight("0"), null);
  assert.equal(parseWeight(""), null);
});

test("reps: number and range", () => {
  assert.deepEqual(parseReps("10"), { min: 10, max: 10 });
  assert.deepEqual(parseReps("6-10"), { min: 6, max: 10 });
  assert.equal(parseReps(""), null);
});

test("durations in every format the sheet used", () => {
  assert.equal(parseDurationSeconds("30 sec"), 30);
  assert.equal(parseDurationSeconds(":20"), 20);
  assert.equal(parseDurationSeconds("3:00"), 180);
  assert.equal(parseDurationSeconds("3 min"), 180);
  assert.equal(parseDurationSeconds("20"), 20);
  assert.equal(parseDurationSeconds("8-10"), null);
});

test("timestamps: midnight means date only", () => {
  assert.deepEqual(parseTimestamp("8/15/2026 13:14:39", "-07:00"), {
    date: "2026-08-15",
    at: "2026-08-15T13:14:39-07:00",
  });
  assert.deepEqual(parseTimestamp("4/18/2026 0:00:00", "-07:00"), { date: "2026-04-18", at: null });
  assert.deepEqual(parseTimestamp("8/10/2026", "-07:00"), { date: "2026-08-10", at: null });
});

test("clock times and ratings", () => {
  assert.equal(parseClockTime("5:30 AM"), "05:30:00");
  assert.equal(parseClockTime("7:00 PM"), "19:00:00");
  assert.equal(parseClockTime("12:00 PM"), "12:00:00");
  assert.equal(parseRating("5+"), 6);
  assert.equal(parseRating("3"), 3);
  assert.equal(parseRating(""), null);
});

test("expandSets: straight sets", () => {
  const sets = expandSets(3, parseReps("10"), parseWeight("60"));
  assert.equal(sets.length, 3);
  assert.deepEqual(sets[2], { setNumber: 3, side: "both", tag: "working", reps: 10, weightLb: 60 });
});

test("expandSets: drop set steps weight down and reps up", () => {
  const sets = expandSets(5, parseReps("6-10"), parseWeight("95-65"));
  assert.deepEqual(
    sets.map((s) => [s.weightLb, s.reps, s.tag]),
    [
      [95, 6, "working"],
      [87.5, 7, "drop"],
      [80, 8, "drop"],
      [72.5, 9, "drop"],
      [65, 10, "drop"],
    ],
  );
});

test("expandSets: left/right split doubles the rows", () => {
  const sets = expandSets(3, parseReps("10"), parseWeight("35/30"));
  assert.equal(sets.length, 6);
  assert.deepEqual(
    sets.slice(0, 2).map((s) => [s.side, s.weightLb]),
    [
      ["left", 35],
      ["right", 30],
    ],
  );
});

test("lb to kg round-trips at display precision", () => {
  for (const lb of [2.5, 45, 95, 135, 210, 250]) {
    assert.equal((Number(lbToKg(lb)) / 0.45359237).toFixed(1), lb.toFixed(1));
  }
});
