# 0006. Personal data never enters the public repository

**Status:** Accepted · 2026-12-10

## Context

This repository is public as a portfolio piece. The original training log contains personal health information: injuries, pain and medical history written in free-text notes.

## Decision

- Real exports and imports live in `data/private/`, which is gitignored, and in the private Neon database. Nothing else.
- The **import script** is committed; the data it reads is not.
- Tests, demos, screenshots and seed data use generated sample users and made-up notes only.
- Secrets live in Vercel, Neon and n8n settings plus a local `.env`; only `.env.example` is committed.
- In the product, workout notes are private by default, even within a team.

## Consequences

- Contributors (human or AI) must never paste real log content into issues, pull requests, fixtures or commit messages.
- A pre-merge review step checks new fixtures for real data.
