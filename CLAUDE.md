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

# Content validation
npm run validate

# Electron
npm run electron:dev
npm run electron:build  # Production build (.exe)
```

## Tech Stack

- **Language:** TypeScript (strict mode)
- **UI:** React 19 + Tailwind CSS v4
- **State:** Zustand with `persist` middleware (`localStorage`, prefix `wkc-*-store`)
- **Animation:** Framer Motion
- **Audio:** Howler.js (BGM) + Web Audio API (programmatic SFX)
- **Build:** Vite
- **Desktop:** Electron + electron-builder
- **Testing:** Vitest + React Testing Library
- **Content validation:** Zod schemas

## Architecture

```
src/
  assets/
    backgrounds/  SVG scene backgrounds (GateEntrance, Courtyard, AcademyHall, StudyHall, Dormitory)
    portraits/    SVG character portraits with expression variants (ShenHe, LuYan, SuWan, JiBai, PeiZheng)
  screens/        Page-level components (StoryScreen, ReviewScreen, ChallengeScreen, ProfileScreen,
                  MainMenuScreen, SettingsScreen, ChallengeSelectScreen)
  components/
    common/       Shared UI (FlashCard, ErrorBoundary, ContentErrorState)
    story/        Visual novel (DialogueBox, CharacterDisplay, ChoicePanel, Background)
    mini-games/   Grammar quiz, reading comprehension, vocabulary
    ui/           SkillRadar, DailyQuestList, ProgressBar, Modal, StreakBanner, LoadingScreen, Timer
  systems/        Pure logic, zero UI dependencies
    srs/          SM-2 algorithm (sm2.ts, reviewQueue.ts, leechDetector.ts, cardSeeder.ts)
    audio/        Audio manager, programmatic SFX synthesis, audio key constants
    dialogue/     JSON-driven branching dialogue state machine (dialogueEngine.ts)
    scoring/      grammarScorer.ts, readingScorer.ts
    progression/  xpCalculator.ts, rankSystem.ts, skillSystem.ts
    quest/        dailyQuestGen.ts, questTracker.ts, streakManager.ts
  stores/         Zustand stores (playerStore, srsStore, storyStore, questStore, settingsStore)
  data/           database.ts (sql.js), contentLoader.ts, fallbackContent.ts, repositories/
  types/          TypeScript type definitions (game.ts, story.ts, srs.ts, content.ts)
  hooks/          React hooks (useContent, useAudio, useTypewriter, useChallengeSession)
content/          Educational content JSON (vocabulary/, grammar/, reading/, story/)
tests/            Mirrors src/ structure
tools/            CLI tools (validate-content.ts)
```

## Key Systems

### Visual Novel
- **Background system:** SVG React components registered by string key in `src/assets/backgrounds/index.ts`
- **Portrait system:** SVG components with expression props in `src/assets/portraits/index.ts`
- **Scene transitions:** Background key stored per node in chapter JSON; tracked via React state in StoryScreen
- **Keyboard navigation:** Space/Enter advances dialogue; 1-4 selects choices; Escape returns to menu
- **Inline challenges:** `triggerChallenge` nodes launch GrammarQuiz overlay via `useChallengeSession` hook (no screen navigation)
- **Story persistence:** Progress saved to `storyStore` (chapterId, nodeId, visitedNodes, choicesMade)

### Audio
- `src/systems/audio/audioManager.ts` — singleton managing BGM (Howler.js) and SFX
- `src/systems/audio/programmaticSfx.ts` — Web Audio API synthesis (no audio files needed for SFX)
- SFX keys: page-turn, choice-select, correct, incorrect, level-up, button-click, challenge-start/complete
- **SFX integrated into UI:** StoryScreen (page-turn, level-up, challenge-start), ChallengeScreen (correct/incorrect, challenge-complete), ReviewScreen (correct/incorrect), ChoicePanel (choice-select), MainMenuScreen (button-click)
- BGM keys registered but no audio files yet (placeholder paths)
- Listens to settingsStore for volume changes

### SRS (Spaced Repetition)
- SM-2 algorithm in `src/systems/srs/sm2.ts` (pure functions)
- Review queue managed by `srsStore` with `addCards()` for batch seeding
- `cardSeeder.ts` auto-seeds cards from vocabulary, sorted by difficulty
- Cards graded 0-5; grade >= 3 = correct
- XP: grade 5/4 = 15xp, grade 3 = 10xp, grade < 3 = 0xp

### Dialogue Engine
- `src/systems/dialogue/dialogueEngine.ts` — pure function state machine
- Driven by chapter JSON in `content/story/`
- Features: skill gates, branching choices, challenge triggers, per-node backgrounds
- `StoryState.visitedNodes` is `readonly string[]` (not Set, for JSON serialization)
- All functions return new state objects (never mutate)

### Content Loading
- `src/data/contentLoader.ts` uses `safeJsonParse` pattern
- Returns `{ items, errors }` — never throws on invalid input
- Zod schemas validate structure; errors are collected, not thrown
- Content JSON lives in `content/` directory
- `tools/validate-content.ts` for CLI validation

### Scoring
- `readingScorer.ts`: main-idea questions = 15 points, standard = 10 points
- `grammarScorer.ts`: standard scoring with time bonus

### Streak System
- `streakManager.ts`: `checkStreak(lastCheckInDate, today)` returns `{ streakDays, isNewDay, streakBroken }`
- Gaps > 1 day reset streak to 1

## Conventions

- **Immutability:** All interface fields use `readonly`. Updates via spread operator. Never mutate.
- **No `any`:** Use proper types or `unknown` with narrowing.
- **Pure systems:** Files in `systems/` have zero UI or store dependencies (except audioManager which imports settingsStore).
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
  story/        Chapter JSON with per-node backgrounds (chapter-01.json, characters.json)
```

Vocabulary JSON schema: `{ id, word, phonetic, partOfSpeech, definitionZh, examples[], tags[], difficulty }`
Dialogue node schema: `{ id, text, characterId?, expression?, background?, nextNodeId?, choices?, triggerChallenge?, skillGate? }`

## Keyboard Navigation

| Screen | Key | Action |
|--------|-----|--------|
| StoryScreen | Space/Enter | Advance dialogue |
| StoryScreen | Escape | Return to menu |
| ChoicePanel | 1-4 | Select choice |
| GrammarQuiz | 1-4 | Select answer |
| GrammarQuiz | Enter/Space | Continue after answering |
| MainMenuScreen | Arrow Up/Down | Navigate menu items |
| MainMenuScreen | Enter | Select focused item |

## Testing

- 25 test files, 509 tests, all passing
- Key test areas: SM-2 algorithm, dialogue engine, content loader, scoring, quest system, card seeder, registries, audio
- Run `npx vitest run` before every commit

## Known Limitations

- No audio files yet (BGM placeholder paths registered but commented out)
- No writing module (Phase 3)
- Cloze/fill-in-blank not implemented (Phase 2+)
- Database layer uses sql.js (SQLite WASM) but repository layer is minimal
- Only Chapter 1 story content exists
- No app icon yet (electron-builder uses default)
