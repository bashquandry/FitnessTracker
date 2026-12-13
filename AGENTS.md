# AGENTS.md

Conventions for anyone working in this repository: people and AI coding tools alike (Claude, Antigravity/Gemini, GPT/Codex). Read this before changing anything.

## Source of truth

1. **`docs/spec.md`** says what the product does. If a change alters behavior, update the spec in the same pull request.
2. **`packages/db/src/schema/`** is the database. The tables, columns and relations defined there are authoritative; `docs/data-model.md` explains them.
3. **`docs/decisions/`** records why things are the way they are. Don't reverse a decision silently: add a new record that supersedes it.
4. **The API contract** (`apps/api/openapi.yaml`, from Phase 1) is the only interface between the backend and the apps. UI work builds against the contract, never against the database directly.

## Workflow

- Never commit to `main` directly. Branch as `phase-N/short-description` or `fix/short-description`, open a pull request, and describe what changed and why.
- Each pull request gets a Vercel preview deployment with its own Neon database branch.
- Keep pull requests focused: one feature, fix or decision each.
- CI must pass: `npm run typecheck`, `npm test` and `npm run db:verify`.

## Database rules

- Change the schema only in `packages/db/src/schema/`, then run `npm run db:generate` to create a migration. Never hand-edit a migration that has been merged.
- Store weights in **kilograms**, distances in **meters**, durations in **seconds**. Convert for display only. See [ADR 0004](docs/decisions/0004-canonical-units.md).
- Primary keys are UUIDs (`uuid` with `gen_random_uuid()`).
- Table and column names are `snake_case`; TypeScript names are `camelCase`.
- Every user-owned row carries a `user_id` (or `owner_user_id`). Every query that reads user data filters by it.
- Logged sessions are history: never rewrite a completed session because a plan changed. See [ADR 0003](docs/decisions/0003-live-plans-frozen-history.md).

## Privacy rules (this repository is public)

- **Never commit personal data.** Real workout logs, health notes and spreadsheet exports live in `data/private/` (gitignored) or in the database, nowhere else.
- Demos, screenshots and tests use generated sample data only.
- Secrets (database URLs, API keys) live in Vercel/Neon/n8n settings and a local `.env`. Only `.env.example` is committed.

## Code style

- TypeScript everywhere, `strict` mode.
- Prefer plain, readable code over clever code; this repository is meant to be read.
- Numbers the AI coach relies on (volume, fatigue, plate math) are computed in code and tested. The AI interprets results; it does not do the arithmetic.
