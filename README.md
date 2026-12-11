# FitnessTracker

A mobile-first strength and conditioning tracker built around how people actually train: plans you can reuse and rearrange, set-by-set logging that allows going off-script, and an AI coach that reviews your sessions and helps build plans around the equipment you really have.

This repository is also a portfolio piece that documents the development process itself: spec first, decisions recorded, database before UI, and every change landing through a pull request with its own preview environment.

## Status

**Phase 0 — foundations.** Product spec, data model and database schema. No app UI yet.

## Where to start reading

| Document | What it covers |
| --- | --- |
| [docs/spec.md](docs/spec.md) | What the product does and for whom |
| [docs/data-model.md](docs/data-model.md) | How the data fits together, with a diagram |
| [docs/roadmap.md](docs/roadmap.md) | Phases and what ships in each |
| [docs/import.md](docs/import.md) | Importing the original spreadsheet history |
| [docs/decisions/](docs/decisions/) | Architecture decision records: the *why* behind the choices |
| [AGENTS.md](AGENTS.md) | Conventions every contributor, human or AI, follows |

## Stack

| Layer | Choice |
| --- | --- |
| Mobile app | React Native (Expo), phone and tablet |
| Web dashboard and admin | React (Next.js), later phases |
| API | Node + TypeScript on Vercel |
| Database | Postgres on Neon, schema in Drizzle ORM |
| Automation | n8n for background workflows (AI reviews, notifications, content) |

## Repository layout

```
apps/            mobile, api, web, admin (added as each phase begins)
packages/db      database schema, migrations, migration test
docs/            spec, data model, roadmap, decision records
```

## Development

```bash
npm install
npm run typecheck
npm run db:generate   # generate a migration after editing the schema
npm run db:verify     # apply all migrations to an in-memory Postgres
```
