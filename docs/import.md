# Importing the original spreadsheet

The app started as a Google Sheet plus a Google Form. `packages/db/scripts/import-spreadsheet/` moves that history into the database so the app, charts and AI coach have months of real data from day one.

The script is public; the data is not. Exports live in `data/private/`, which git ignores ([ADR 0006](decisions/0006-private-data-out-of-repo.md)).

## Run it

1. In Google Sheets, export each sheet with **File → Download → Comma-separated values**: `Exercises`, `Log`, `Schedule`, `Equipment`, `Suppliments`, `Progression`. Save them as `data/private/sheets/<Sheet name>.csv`.
2. Dry run against a throwaway in-memory database:
   ```bash
   npm run db:import -- --email you@example.com --name "Your Name" --dry-run
   ```
3. Read `data/private/import-report.md`: counts plus every assumption the import made.
4. Import for real (one transaction; it refuses to run twice for the same email):
   ```bash
   DATABASE_URL=... npm run db:import -- --email you@example.com --name "Your Name"
   ```

## What maps where

| Sheet | Becomes |
| --- | --- |
| Exercises | Shared exercise library (category, focus, movement pattern, what it measures, one-sided or not) plus the user's rating and status for each |
| Log | Workout sessions (one per date), exercises in order, **one row per set**, and notes |
| Schedule | One workout per training day and a "Spreadsheet week" template |
| Equipment | Equipment items, with duplicate plates grouped into quantities |
| Suppliments | Supplement library and the daily schedule by time slot |
| Progression | Goals |
| Stats, Variables, Sheet11 | Not imported (calculated views, drop-down lists, a test sheet) |

## How messy cells are read

| Cell | Read as |
| --- | --- |
| Weight `85-65` with 6 sets | A drop set: weights step evenly from 85 to 65 lb (rounded to 2.5 lb), reps step across the rep range |
| Weight `35/32.5` | Left 35 lb, right 32.5 lb: each set becomes a left row and a right row |
| Reps `6-10` without a weight range | The low end, 6 |
| Time `30 sec`, `:20`, `3:00`, `3 min` | Seconds |
| Timestamp at `0:00:00` | Date only; no time of day |
| Same exercise logged in several rows on one day | One exercise in the session, sets numbered in order |
| Misspellings (`Sangbag Shoulder`, `1-Arm Dumbbell Curl`) | The canonical exercise, kept as an alias for search |

Classification that the sheet doesn't carry (movement pattern, unilateral, measured fields, fatigue cost) lives in `catalog.ts`. The parsing rules are unit-tested in `parse.test.ts`.
