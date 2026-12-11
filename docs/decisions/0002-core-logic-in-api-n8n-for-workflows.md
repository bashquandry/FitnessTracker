# 0002. Core logic in the API; n8n only for background workflows

**Status:** Accepted · 2026-12-10

## Context

n8n is available and good at wiring services together. It would be possible to put much of the application's behavior in n8n workflows, but logic there is harder to test, review and version than code.

## Decision

- **All domain logic lives in the API:** workouts, scheduling, sliding and skipping days, logging, set math, volume and fatigue calculations, plate math, permissions.
- **n8n runs side workflows** triggered by events the API emits:
  - AI session reviews and note-insight extraction, run in the background after a session finishes
  - reminders and weekly summaries
  - delivering published content and push notifications
  - admin reports
- n8n writes results back through the API, never straight into the database.
- Workflows are exported as JSON into `/n8n` in this repository.

## Consequences

- The app keeps working if n8n is down; only background extras pause.
- Every workflow is reviewable in a pull request alongside the code it depends on.
