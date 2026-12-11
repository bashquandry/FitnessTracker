# 0003. Plans are live references; sessions are frozen snapshots

**Status:** Accepted · 2026-12-10

## Context

Users build reusable workouts ("Heavy Chest"), arrange them into week templates and programs, and expect a change to a workout to appear everywhere it is scheduled. They also need an accurate history: what the plan said on the day they trained, for progress charts and AI review.

## Decision

- **Calendar days point to workouts; they don't copy them.** Editing a workout changes every future day that uses it.
- **Starting a session freezes the plan.** The session stores a JSON snapshot of the workout as it was, and each session exercise keeps its own copy of its targets. Later edits never touch it.
- **"Just this day" edits** create a one-off workout (`kind = one_off`, linked to its parent by `parent_workout_id`) and point that single calendar day at it.
- **Branching** is a fork: a new workout with `parent_workout_id` set. No separate version table is needed; lineage plus session snapshots give the full history.

## Consequences

- Simple mental model: the future is live, the past is frozen.
- Snapshots duplicate some data per session. That is a deliberate trade for history that can't drift.
- "Everywhere" swaps are a bulk update across the user's workouts, done in a single transaction.
