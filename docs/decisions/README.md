# Architecture decision records

Short records of significant decisions: the context, what was decided and what it costs. A decision is never edited to reverse it; a new record supersedes it.

| # | Decision | Status |
| --- | --- | --- |
| [0001](0001-stack-and-hosting.md) | TypeScript monorepo: Expo app, API on Vercel, Postgres on Neon | Accepted |
| [0002](0002-core-logic-in-api-n8n-for-workflows.md) | Core logic in the API; n8n only for background workflows | Accepted |
| [0003](0003-live-plans-frozen-history.md) | Plans are live references; sessions are frozen snapshots | Accepted |
| [0004](0004-canonical-units.md) | Store metric units; convert for display | Accepted |
| [0005](0005-set-level-logging.md) | Log every set as its own record | Accepted |
| [0006](0006-private-data-out-of-repo.md) | Personal data never enters the public repository | Accepted |

Template: copy any record, number it next, and keep it under a page.
