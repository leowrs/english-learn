# The Word Keeper's Chronicle (english_learn)

## Quick Reference

```bash
# Dev server
npm run dev

# Tests (Vitest)
npx vitest run              # all tests
npx vitest run --reporter=verbose  # verbose output
npx vitest run tests/systems/srs   # specific directory

# E2E Tests (Playwright)
npm run e2e                 # run E2E tests
npx playwright test --ui    # interactive UI mode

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
- **Audio:** Howler.js (BGM fallback) + Web Audio API (programmatic SFX & BGM) + SpeechSynthesis API (TTS pronunciation)
- **Build:** Vite
- **Desktop:** Electron + electron-builder
- **Testing:** Vitest + React Testing Library
- **E2E Testing:** Playwright (Chromium)
- **CI:** GitHub Actions (type-check + test + validate)
- **Content validation:** Zod schemas

## Architecture

```
src/
  assets/
    backgrounds/  SVG scene backgrounds (GateEntrance, Courtyard, AcademyHall, StudyHall, Dormitory, Library, Garden)
    portraits/    SVG character portraits with expression variants (ShenHe, LuYan, SuWan, JiBai, PeiZheng)
  screens/        Page-level components (StoryScreen, ReviewScreen, ChallengeScreen, ProfileScreen,
                  MainMenuScreen, SettingsScreen, ChallengeSelectScreen, ChapterSelectScreen, WritingScreen, StatsScreen)
  components/
    common/       Shared UI (FlashCard with TTS pronunciation, ErrorBoundary, ContentErrorState)
    story/        Visual novel (DialogueBox, CharacterDisplay, ChoicePanel, Background)
    mini-games/   Grammar quiz, reading comprehension, vocabulary quiz, cloze fill-in-blank (multi-blank), writing exercise, listening comprehension
    ui/           SkillRadar, DailyQuestList, ProgressBar, Modal, StreakBanner, LoadingScreen, Timer, StatsChart, AchievementToast
    challenge/    Reusable challenge components (ProgressHeader, ChallengeSummary)
  systems/        Pure logic, zero UI dependencies
    srs/          SM-2 algorithm (sm2.ts, reviewQueue.ts, leechDetector.ts, cardSeeder.ts)
    audio/        Audio manager, programmatic SFX synthesis, programmatic BGM synthesis, audio key constants, speechService (TTS)
    dialogue/     JSON-driven branching dialogue state machine (dialogueEngine.ts)
    scoring/      grammarScorer.ts, readingScorer.ts, vocabScorer.ts, clozeScorer.ts (multi-blank), writingScorer.ts, listeningScorer.ts
    progression/  xpCalculator.ts, rankSystem.ts, skillSystem.ts
    quest/        dailyQuestGen.ts, questTracker.ts, streakManager.ts
    adaptive/     difficultyEngine.ts — ELO-style adaptive difficulty recommendations
    achievement/  achievementDefs.ts, achievementChecker.ts — 20 achievement definitions + checker
  stores/         Zustand stores (playerStore, srsStore, storyStore, questStore, settingsStore, achievementStore)
  data/           database.ts (sql.js), contentLoader.ts, fallbackContent.ts, repositories/
  types/          TypeScript type definitions (game.ts, story.ts, srs.ts, content.ts)
  hooks/          React hooks (useContent, useAudio, useTypewriter, useChallengeSession, useChallengeFlow)
  utils/          Utility functions (shuffle.ts — Fisher-Yates shuffle, formatTime.ts)
content/          Educational content JSON (vocabulary/, grammar/, reading/, story/, cloze/, writing/, listening/)
tests/            Mirrors src/ structure
e2e/              Playwright E2E tests (story-playthrough, challenge-session, navigation)
tools/            CLI tools (validate-content.ts)
.github/          GitHub Actions CI workflow
```

## Key Systems

### Visual Novel
- **Background system:** SVG React components registered by string key in `src/assets/backgrounds/index.ts`
- **Portrait system:** SVG components with expression props in `src/assets/portraits/index.ts`
- **Scene transitions:** Background key stored per node in chapter JSON; tracked via React state in StoryScreen
- **Keyboard navigation:** Space/Enter advances dialogue; 1-4 selects choices; Escape returns to menu
- **Inline challenges:** `triggerChallenge` nodes launch GrammarQuiz, VocabularyQuiz, or ClozeQuiz overlay via `useChallengeSession` hook (no screen navigation)
- **Story persistence:** Progress saved to `storyStore` (chapterId, nodeId, visitedNodes, choicesMade, completedChapters)
- **Chapter select:** ChapterSelectScreen shows all chapters with lock/unlock status based on completion and skill requirements
- **Screen transitions:** AnimatePresence + motion.div fade transitions (300ms) on all screen changes

### Audio
- `src/systems/audio/audioManager.ts` — singleton managing BGM (Howler.js fallback + programmatic) and SFX
- `src/systems/audio/programmaticSfx.ts` — Web Audio API synthesis (no audio files needed for SFX)
- `src/systems/audio/programmaticBgm.ts` — Web Audio API BGM synthesis (4 tracks: main-menu, story, challenge, review)
- `src/systems/audio/speechService.ts` — SpeechSynthesis API wrapper for TTS pronunciation
- SFX keys: page-turn, choice-select, correct, incorrect, level-up, button-click, challenge-start/complete
- **SFX integrated into UI:** StoryScreen (page-turn, level-up, challenge-start), ChallengeScreen (correct/incorrect, challenge-complete), ReviewScreen (correct/incorrect), ChoicePanel (choice-select), MainMenuScreen (button-click)
- BGM: programmatic synthesis used as primary; Howler.js fallback for file-based BGM if files exist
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
- `vocabScorer.ts`: BASE_POINTS=10, TIME_BONUS_THRESHOLD=10s, difficulty scaling
- `clozeScorer.ts`: BASE_POINTS=10, TIME_BONUS_THRESHOLD=20s, difficulty scaling; `scoreMultiBlankCloze` for multi-blank (per-blank scoring, time bonus only if all correct)
- `writingScorer.ts`: keyword matching (10pts each) + length bonus (5pts if ≥10 chars)
- `listeningScorer.ts`: BASE_POINTS=10 * difficulty, replay penalty (-2 per extra replay), first play free

### Streak System
- `streakManager.ts`: `checkStreak(lastCheckInDate, today)` returns `{ streakDays, isNewDay, streakBroken }`
- Gaps > 1 day reset streak to 1

### Adaptive Difficulty
- `src/systems/adaptive/difficultyEngine.ts` — ELO-style adaptive engine (pure functions)
- Uses weighted accuracy with exponential decay (recent answers weighted more heavily)
- Thresholds: 80% raise, 50% lower difficulty; step size = 1
- `recommendDifficulty(records)` returns `{ min, max, target }` range
- `filterByDifficulty(items, recommendation)` filters questions by difficulty range
- `calculateTagAccuracy(records)` identifies weak tags (sorted weakest first)
- Performance records stored in `playerStore.recentPerformance` (max 100)
- Integrated into App.tsx: grammar, vocabulary, cloze, and listening question selection uses adaptive filtering

### Achievement System
- `src/systems/achievement/achievementDefs.ts` — 20 achievements across 4 categories (learning, streak, mastery, exploration)
- `src/systems/achievement/achievementChecker.ts` — pure functions: `checkNewAchievements`, `buildAchievementStats`, `getAllAchievementsWithStatus`
- `src/stores/achievementStore.ts` — Zustand persist store (`wkc-achievement-store`) with notification queue
- `src/components/ui/AchievementToast.tsx` — fixed-position toast with auto-dismiss (4s), AnimatePresence
- Achievements checked in App.tsx useEffect when learningHistory changes; XP rewards auto-added
- Achievements displayed in ProfileScreen (2-column grid, unlocked/locked styling)

### Stats Dashboard
- `src/screens/StatsScreen.tsx` — learning stats with summary cards, accuracy charts, activity calendar
- `src/components/ui/StatsChart.tsx` — pure SVG components (BarChart, AccuracyBar, ActivityCalendar)
- Data sourced from `playerStore.learningHistory`; no third-party chart libraries

### Performance Recording
- `playerStore.recordPerformance(record)` — feeds adaptive difficulty engine (max 100 records)
- `playerStore.recordLearning(entry)` — feeds stats dashboard + achievement checker (max 500 entries)
- Both called from ChallengeScreen handlers for grammar, reading, vocabulary, cloze, and listening

### Challenge System
- `src/components/challenge/ProgressHeader.tsx` — reusable progress dots bar for all challenge types
- `src/components/challenge/ChallengeSummary.tsx` — result display after challenge completion (score circle, stats, breakdown)
- `src/hooks/useChallengeFlow.ts` — generic hook for challenge question cycling, performance/learning recording
- `src/screens/ChallengeScreen.tsx` — container with GrammarChallengeView, ReadingChallengeView, VocabChallengeView, ClozeChallengeView, ListeningChallengeView
- ChallengeSelectScreen offers 5 challenge types: Grammar, Reading, Vocabulary, Cloze, Listening

### Listening Comprehension
- `src/systems/audio/speechService.ts` — SpeechSynthesis API wrapper (speak, getVoices, isSupported)
- `src/components/mini-games/listening/ListeningQuiz.tsx` — listen to sentence, choose correct Chinese translation
- `src/systems/scoring/listeningScorer.ts` — score with replay penalty (pure functions)
- `src/data/schemas/listeningSchema.ts` — Zod schema for listening questions
- Content: `content/listening/listening-01.json` (15 questions, difficulty 2-5)
- Keyboard: 1-4 select answer, R replay audio, Enter/Space continue
- Adaptive difficulty filtering applied to listening question selection

### E2E Testing
- Playwright configured in `playwright.config.ts` (Chromium desktop, auto-start dev server)
- `e2e/story-playthrough.spec.ts` — story navigation, dialogue advancement, choice selection, Escape return
- `e2e/challenge-session.spec.ts` — challenge type selection, answering, scoring, back navigation
- `e2e/navigation.spec.ts` — all menu entries reachable, keyboard nav, empty states, achievements display

### CI/CD
- `.github/workflows/ci.yml` — GitHub Actions: type-check, vitest, content validation on push/PR
- Triggers on push to main, phase4-deliver, phase5-deliver branches and PRs to main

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
  grammar/      questions.json + advanced-grammar.json (108 questions, difficulty 1-5)
  reading/      Passages + question sets
  story/        Chapter JSON with per-node backgrounds (chapter-01 through chapter-04, characters.json)
  cloze/        Fill-in-the-blank exercises (cloze-grammar-01 through 03 — 40 total)
  writing/      Sentence rewrite and composition prompts (sentence-rewrite-01.json)
  listening/    Listening comprehension (listening-01.json — 15 questions, difficulty 2-5)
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
| VocabularyQuiz | 1-4 | Select answer |
| VocabularyQuiz | Enter/Space | Continue after answering |
| ClozeQuiz | 1-4 | Select answer |
| ClozeQuiz | Tab | Switch between blanks (multi-blank) |
| ListeningQuiz | 1-4 | Select answer |
| ListeningQuiz | R | Replay audio |
| ListeningQuiz | Enter/Space | Continue after answering |
| WritingExercise | Ctrl+Enter | Submit answer |
| MainMenuScreen | Arrow Up/Down | Navigate menu items |
| MainMenuScreen | Enter | Select focused item |
| ReviewScreen | Escape | Return to menu |
| WritingScreen | Escape | Return to menu |
| ChallengeSummary | Escape | Continue / return |
| StatsScreen | Escape | Return to menu |
| ProfileScreen | Escape | Return to menu |

## Testing

- 43 test files, 720 tests, all passing
- Key test areas: SM-2 algorithm, dialogue engine, content loader, scoring (grammar, reading, vocab, cloze, writing, listening), quest system, card seeder, registries, audio, speechService, schemas, adaptive difficulty, achievement checker, stats dashboard, chapter 3-4 content validation, listening content validation, ProgressHeader, ChallengeSummary, useChallengeFlow, formatTime
- E2E: 3 Playwright spec files covering story, challenges, navigation
- Run `npx vitest run` before every commit

## Known Limitations

- BGM uses programmatic Web Audio API synthesis (no audio files); Howler.js fallback available if files are added
- Database layer uses sql.js (SQLite WASM) but repository layer is minimal
- No app icon yet (electron-builder uses default)
- Writing scorer uses simple keyword matching (no NLP)
- E2E tests require dev server running (auto-started by Playwright config)
- CI does not run E2E tests (browser not available in CI without additional setup)
