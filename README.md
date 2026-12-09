# The Word Keeper's Chronicle (`english-learn`)

A cross-platform desktop and web English learning RPG designed for TEM-4 preparation, combining interactive story chapters, adaptive spaced repetition (SM-2), writing practice, and daily quest progression.

## Key Features

- **Spaced Repetition System (SRS):** SM-2 scheduling engine (`src/systems/srs/`) with card seeding, leech detection, and local-date review tracking.
- **Interactive Story & Challenge Loop:** Branching dialogue chapters, vocabulary/grammar challenges, mini-games, and writing practice screens.
- **Local Persistence & Schema Validation:** Client-side state persistence with Zustand, `sql.js`, Zod schema validation, and versioned state migrations (`src/data/migrations/`, `src/stores/persistUtils.ts`).
- **Desktop Packaging & Quality Verification:** Packaged for desktop via Electron + Vite, backed by TypeScript strict type-checking, Vitest unit/component tests, content validation scripts, and Playwright end-to-end tests.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Zustand, Zod
- **Desktop & Storage:** Electron, `sql.js`, Howler.js
- **Testing & QA:** Vitest, Testing Library, Playwright (E2E)

## Project Layout

```text
src/
  components/   # Reusable UI, challenge, story, and mini-game components
  data/         # SQLite/sql.js layer, repositories, schemas, and migrations
  hooks/        # Custom React hooks for sessions, audio, and local date keys
  screens/      # Application screens (Story, Challenge, Review, Writing, Stats)
  stores/       # Zustand state stores and persistence migrations
  systems/      # Core domain logic (SRS, adaptive difficulty, scoring, quests, achievements)
electron/       # Electron main and preload entry points
tests/          # Unit and component test suites (Vitest)
e2e/            # End-to-end browser tests (Playwright)
tools/          # Content validation, packaging, and smoke-test utilities
```

## Getting Started

```bash
npm install
npm run dev
```

## Verification

```bash
npm run typecheck
npm run typecheck:tests
npm test
npm run validate
```

To build and smoke-test the Electron desktop package:

```bash
npm run electron:verify
```
