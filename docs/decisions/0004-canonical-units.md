# 0004. Store metric units; convert for display

**Status:** Accepted · 2026-12-10

## Context

Users train in pounds or kilograms, and yards or meters. The first user trains in pounds and yards. Charts, comparisons, goals and the AI coach all need one consistent unit.

## Decision

- Weights are stored in **kilograms** as `numeric(8,3)`.
- Distances are stored in **meters** as `numeric(9,2)`.
- Durations are stored in **seconds** as integers.
- Each user has a preferred `weight_unit` (lb/kg) and `distance_unit` (yd/m). All conversion happens at the edges: input and display.
- Equipment such as plates keeps the **nominal label** the user knows ("45 lb plate") alongside the stored kilograms, so plate math can present familiar numbers.

## Consequences

- 135 lb is stored as 61.235 kg and displays back as 135.0 lb when rounded to 0.1. Three decimal places keep lb round-trips exact at display precision.
- One conversion module in `packages/shared`, used by the API and the apps, with tests.
