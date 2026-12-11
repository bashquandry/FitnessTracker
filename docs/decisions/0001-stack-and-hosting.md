# 0001. TypeScript monorepo: Expo app, API on Vercel, Postgres on Neon

**Status:** Accepted · 2026-12-10

## Context

The product is a mobile app first, with a web dashboard and an admin app later. Development is shared between Claude (backend) and other AI tools (interface), so one language and one repository keep everyone on the same types and rules. Vercel and Neon accounts already exist; Netlify was also considered.

## Decision

- **One TypeScript monorepo** (npm workspaces): `apps/mobile`, `apps/api`, `apps/web`, `apps/admin`, `packages/db`, `packages/shared`.
- **Mobile:** React Native with Expo. Distributed as a development build during solo beta; app stores later.
- **API, web and admin:** hosted on **Vercel**.
- **Database:** Postgres on **Neon**, schema defined in **Drizzle ORM** with generated SQL migrations.

## Why Vercel over Netlify

Neon's Vercel integration creates an isolated database branch for every preview deployment and injects its `DATABASE_URL` automatically ([Neon docs](https://neon.com/docs/guides/vercel-native-integration-previews)). Every pull request then gets a live API with its own copy of the database. On Netlify the same flow has to be built by hand with GitHub Actions ([Neon FAQ](https://neon.com/faqs/isolated-postgres-databases-preview-deployments-vercel-netlify)). The later Next.js web and admin apps are also Vercel's home ground.

## Why Drizzle

Schema as TypeScript that reads close to SQL, types shared with the API, and plain SQL migration files that reviewers can read in a pull request.

## Consequences

- Vercel hosts the backend and web only; the phone app is built and distributed through Expo.
- Preview database branches count toward Neon compute limits; old ones need cleanup.
