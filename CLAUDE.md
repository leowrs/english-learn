# The Word Keeper's Chronicle (english_learn)

## Quick Reference

```bash
# Dev server
npm run dev

# Tests (Vitest)
npx vitest run              # all tests
npx vitest run --reporter=verbose  # verbose output
npx vitest run tests/systems/srs   # specific directory

# Type check
npx tsc --noEmit

# Build
npm run build

# Electron
npm run electron:dev
```

## Tech Stack

- **Language:** TypeScript (strict mode)
- **UI:** React 19 + Tailwind CSS v4
- **State:** Zustand with `persist` middleware (`localStorage`, prefix `wkc-*-store`)
- **Animation:** Framer Motion
- **Build:** Vite
- **Desktop:** Electron
- **Testing:** Vitest + React Testing Library
- **Content validation:** Zod schemas

## Architecture

```
src/
  screens/        Page-level components (StoryScreen, ReviewScreen, ChallengeScreen, ProfileScreen)
  components/
    common/       Shared UI (FlashCard, Timer)
    story/        Visual novel (DialogueBox, CharacterDisplay, ChoicePanel, Background)
    mini-games/   Grammar quiz, reading comprehension, vocabulary
    ui/           SkillRadar, DailyQuestList, ProgressBar, Modal, StreakBanner
  systems/        Pure logic, zero UI dependencies
    srs/          SM-2 algorithm (sm2.ts, reviewScheduler.ts, leechDetector.ts)
    dialogue/     JSON-driven branching dialogue state machine (dialogueEngine.ts)
    scoring/      grammarScorer.ts, readingScorer.ts
    progression/  xpCalculator.ts, rankSystem.ts, skillSystem.ts
    quest/        dailyQuestGen.ts, questTracker.ts, streakManager.ts
  stores/         Zustand stores (playerStore, srsStore, storyStore, questStore, settingsStore)
  data/           database.ts (sql.js), contentLoader.ts, repositories/
  types/          TypeScript type definitions (game.ts, story.ts, srs.ts, content.ts)
  hooks/          React hooks (useDialogue, useContent, useSRS)
content/          Educational content JSON (vocabulary/, grammar/, reading/, story/)
tests/            Mirrors src/ structure
```

## Key Systems

### SRS (Spaced Repetition)
- SM-2 algorithm in `src/systems/srs/sm2.ts` (pure functions)
- Review queue managed by `srsStore`
- Cards graded 0-5; grade >= 3 = correct
- XP: grade 5/4 = 15xp, grade 3 = 10xp, grade < 3 = 0xp

### Dialogue Engine
- `src/systems/dialogue/dialogueEngine.ts` — pure function state machine
- Driven by chapter JSON in `content/story/`
- Features: skill gates, branching choices, challenge triggers
- `StoryState.visitedNodes` is `readonly string[]` (not Set, for JSON serialization)
- All functions return new state objects (never mutate)

### Content Loading
- `src/data/contentLoader.ts` uses `safeJsonParse` pattern
- Returns `{ items, errors }` — never throws on invalid input
- Zod schemas validate structure; errors are collected, not thrown
- Content JSON lives in `content/` directory

### Scoring
- `readingScorer.ts`: main-idea questions = 15 points, standard = 10 points
- `grammarScorer.ts`: standard scoring with time bonus

### Streak System
- `streakManager.ts`: `checkStreak(lastCheckInDate, today)` returns `{ streakDays, isNewDay, streakBroken }`
- Gaps > 1 day reset streak to 1

## Conventions

- **Immutability:** All interface fields use `readonly`. Updates via spread operator. Never mutate.
- **No `any`:** Use proper types or `unknown` with narrowing.
- **Pure systems:** Files in `systems/` have zero UI or store dependencies.
- **File size:** 200-400 lines typical, 800 max.
- **Functions:** < 50 lines, no nesting > 4 levels.
- **Testing:** Vitest, 80%+ coverage target, TDD workflow.
- **Commits:** Conventional commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).
- **Language:** Code and comments in English, UI text supports zh-CN.

## Content Structure

```
content/
  vocabulary/   tem4-core-batch{1-5}.json  (500 words total, Zod-validated)
  grammar/      Organized by grammar point (subjunctive, non-finite, etc.)
  reading/      Passages + question sets
  story/        Chapter JSON (chapter-01.json, characters.json)
```

Vocabulary JSON schema: `{ id, word, phonetic, partOfSpeech, definitionZh, examples[], tags[], difficulty }`

## Testing

- 21 test files, 483 tests, all passing
- Key test areas: SM-2 algorithm, dialogue engine, content loader, scoring, quest system
- Run `npx vitest run` before every commit

## Known Limitations (MVP)

- No audio modules yet (listening, dictation planned for Phase 2)
- No writing module (Phase 3)
- Cloze/fill-in-blank not implemented (Phase 2)
- Database layer uses sql.js (SQLite WASM) but repository layer is minimal
- Only Chapter 1 story content exists
- Electron packaging not finalized
