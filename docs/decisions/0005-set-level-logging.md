# 0005. Log every set as its own record

**Status:** Accepted · 2026-12-10

## Context

The spreadsheet logged one row per exercise ("3 sets × 10 @ 60"). Real training goes off-script: warm-ups, drop sets, an extra set for a PR, left and right arms at different weights. The sheet ended up with ranges (`85-65`), splits (`35/32.5`), repeated rows for one exercise, and a corrupted total (`277098`, a rep range read as a date).

## Decision

- Each logged set is a row in `session_sets` with its own reps, weight, distance, time and tag (*warm-up*, *working*, *drop*, *extra*, *PR attempt*, *test*).
- Unilateral exercises log **one row per side** (`side = left | right`); bilateral sets use `side = both`.
- Targets are copied onto the session exercise when it starts; "last time" is always computed from logged sets.

## Consequences

- Any workout, however improvised, is representable exactly.
- Logging must stay fast in the UI: one tap logs a set matching the target.
- Summaries (total reps, volume, top set) are computed, never stored by hand.
