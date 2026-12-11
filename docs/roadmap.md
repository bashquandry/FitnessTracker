# Roadmap

Each phase is a GitHub milestone. Work lands through pull requests, each with a Vercel preview and its own Neon database branch.

| Phase | Goal | Main deliverables |
| --- | --- | --- |
| **0. Foundations** | Everything else can be built on top | Spec, decision records, database schema and migrations, migration test, CI, repo conventions |
| **1. Core backend** | The API the app talks to | Auth, API contract (OpenAPI), endpoints for library, workouts, templates, programs, calendar, sessions and sets; seed data; history import |
| **2. Core app** | Train with it daily | Expo app: Today, session, exercise and logging screens; offline sync; plan editing; progress charts |
| **3. AI coach** | Feedback that uses the data | Session review, schedule check, note insights, intentions resurfacing (n8n background jobs) |
| **4. Equipment** | Plans that fit real gear | Equipment inventory, photo setup, plate math, AI plan builder |
| **5. Teams, supplements, content** | Beyond one user | Teams and visibility, supplement schedule, admin-published content with targeting |
| **6. Web** | See and share progress | Web dashboard, share links, admin app (users, usage, AI cost, content) |
| **Later** | Undecided | Anonymous comparisons, exercise media library at scale |

## Phase 0 checklist

- [x] Product spec
- [x] Decision records for stack, automation, plan/history model, units, set-level logging, privacy
- [x] Database schema (Drizzle) and first migration
- [x] Migration test against a real Postgres engine, run in CI
- [ ] Seed data: shared exercise library and sample (fake) user
- [x] History import script (reads from `data/private/`, never committed); see [import.md](import.md)
- [ ] Connect Vercel and Neon; confirm preview database branches
