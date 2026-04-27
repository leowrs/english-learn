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
npm run e2e:ui              # interactive UI mode

# Type check
npx tsc --noEmit

# Build
npm run build

# Content validation
npm run validate

# Full local gate (matches CI)
npm run check:all

# Electron
npm run electron:dev
npm run electron:build  # Production build (.exe)
npm run electron:verify # Build + packaged smoke test
```

## Tech Stack

- **Language:** TypeScript (strict mode)
- **UI:** React 19 + Tailwind CSS v4
- **State:** Zustand with versioned `persist` middleware (`localStorage`, prefix `wkc-*-store`)
- **Animation:** Framer Motion
- **Audio:** Howler.js (BGM fallback) + Web Audio API (programmatic SFX & BGM) + SpeechSynthesis API (TTS pronunciation)
- **Build:** Vite
- **Desktop:** Electron + electron-builder
- **Testing:** Vitest + React Testing Library
- **E2E Testing:** Playwright (Chromium)
- **CI:** GitHub Actions (Ubuntu type-check/test/validate/Playwright E2E + Windows desktop smoke via `electron:verify`)
- **Content validation:** Zod schemas

## Architecture

```
src/
  assets/
    backgrounds/  SVG scene backgrounds (GateEntrance, Courtyard, AcademyHall, StudyHall, Dormitory, Library, Garden)
    portraits/    SVG character portraits with expression variants (ShenHe, LuYan, SuWan, JiBai, PeiZheng)
  screens/        Page-level components (StoryScreen, ReviewScreen, ChallengeScreen, ProfileScreen,
                  MainMenuScreen, SettingsScreen, ChallengeSelectScreen, ChapterSelectScreen,
                  ChapterReplayScreen, WritingScreen, StatsScreen)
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
e2e/              Playwright E2E tests (story-playthrough, challenge-session, navigation, review-writing)
tools/            CLI tools (validate-content.ts)
.github/          GitHub Actions CI workflow
public/           Generated story art assets (art/backgrounds/*.png, art/portraits/*.png)
```

## Key Systems

### Visual Novel
- **Background system:** SVG React components registered by string key in `src/assets/backgrounds/index.ts`
- **Portrait system:** SVG components with expression props in `src/assets/portraits/index.ts`
- **Scene transitions:** Background key stored per node in chapter JSON; tracked via React state in StoryScreen
- **Keyboard navigation:** Space/Enter advances dialogue; 1-4 selects choices; Escape triggers Save & Exit
- **Inline challenges:** `triggerChallenge` nodes launch GrammarQuiz, VocabularyQuiz, ClozeQuiz, ListeningQuiz, or ReadingChallenge overlay via `useChallengeSession` hook (no screen navigation)
- **Story persistence:** Progress saved to `storyStore` (chapterId, nodeId, visitedNodes, choicesMade, completedChapters, manual save slots)
- **Story save/load UX:** StoryScreen exposes `Save Slot` + `Save & Exit`; ChapterSelectScreen shows `Continue Story` and manual save previews with load/delete actions
- **Chapter completion loop:** Completing a chapter captures mapped `chapterIds` vocabulary into SRS and shows a target-word recap before returning to menu
- **Chapter replay/listen mode:** Completed chapters expose `Listen to Chapter` entries in ChapterSelectScreen; ChapterReplayScreen plays individual story lines through `speechService`
- **Generated story art:** Runtime prefers PNG portraits/backgrounds from `public/art/`, including asset-backed late-story backgrounds (`forbidden-archive`, `subjunctive-gate`, `final-word-chamber`), then falls back to SVG registries and placeholders when assets are missing or fail to load
- **Chapter select:** ChapterSelectScreen shows all chapters with lock/unlock status based on completion, skill requirements, save previews, and completed-chapter replay entries
- **Story settings routing:** Story mode can open Settings and return to the same chapter state
- **Screen transitions:** AnimatePresence + motion.div fade transitions (300ms) on all screen changes
- **Ending system:** Chapter 8 ending nodes display special "The End" screen with ending title, credits, and return-to-menu button
- **Story arc (8 chapters):**
  - Ch1 "The First Word" — Entrance, Resonance awakening (gate-entrance, courtyard, study-hall, dormitory)
  - Ch2 "The Library of Echoes" — Library study, meets SuWan (library, garden)
  - Ch3 "The Forbidden Archive" — Forbidden zone, meets JiBai/PeiZheng (library, garden)
  - Ch4 "The First Trial" — Academy exam, JiBai rivalry (academy-hall, study-hall)
  - Ch5 "Bonds and Rivalries" — Post-exam relationships, PeiZheng clues (dormitory, courtyard)
  - Ch6 "The Subjunctive Gate" — Gate investigation, PeiZheng reveal (garden, library)
  - Ch7 "Helix's Shadow" — Helix Academy threat, alliance choices (academy-hall, gate-entrance)
  - Ch8 "The Final Word" — Finale with 3 endings: Seal (grammar≥4), Control (lexicon≥4), Compromise (default)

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
- Review queue managed by `srsStore` with `addCards()` for batch seeding and `captureVocabulary()` for explicit story/challenge captures
- `cardSeeder.ts` auto-seeds cards from vocabulary, sorted by difficulty, and can create ordered cards from vocabulary entries the learner just encountered
- Story vocabulary challenges capture the displayed words into SRS with source context (`chapterId`, `challengeId`, label, example sentence) and dedupe by `vocabularyId`
- Chapter completion captures vocabulary entries mapped by `chapterIds` into SRS with chapter source context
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
- `useStoryContent` falls back to bundled characters / intro chapter when story files are missing, while still surfacing file-level validation errors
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
- Data sourced from `playerStore.learningHistory`; includes grammar, reading, vocabulary, cloze, listening, and writing accuracy; no third-party chart libraries

### Performance Recording
- `playerStore.recordPerformance(record)` — feeds adaptive difficulty engine (max 100 records)
- `playerStore.recordLearning(entry)` — feeds stats dashboard + achievement checker (max 500 entries)
- Both called from ChallengeScreen handlers for grammar, reading, vocabulary, cloze, and listening

### Challenge System
- `src/components/challenge/ProgressHeader.tsx` — reusable progress dots bar for all challenge types
- `src/components/challenge/ChallengeSummary.tsx` — result display after challenge completion (score circle, stats, breakdown)
- `src/hooks/useChallengeFlow.ts` — generic hook for challenge question cycling, performance/learning recording, XP rewards, skill XP, and daily quest progress
- `src/screens/ChallengeScreen.tsx` — container with GrammarChallengeView, ReadingChallengeView, VocabChallengeView, ClozeChallengeView, ListeningChallengeView
- ChallengeSelectScreen offers 5 challenge types: Grammar, Reading, Vocabulary, Cloze, Listening

### Listening Comprehension
- `src/systems/audio/speechService.ts` — SpeechSynthesis API wrapper (speak, getVoices, isSupported)
- `src/components/mini-games/listening/ListeningQuiz.tsx` — listen to sentence, choose correct Chinese translation
- `src/systems/scoring/listeningScorer.ts` — score with replay penalty (pure functions)
- `src/data/schemas/listeningSchema.ts` — Zod schema for listening questions
- Content: `content/listening/listening-01` through `listening-06` (80 questions, D1-5; daily, academic, news, and idiom sets)
- Keyboard: 1-4 select answer, R replay audio, Enter/Space continue
- Adaptive difficulty filtering applied to listening question selection

### E2E Testing
- Playwright configured in `playwright.config.ts` (Chromium desktop, auto-start dev server on `127.0.0.1:5173` with `--strictPort`)
- `e2e/story-playthrough.spec.ts` — story navigation, dialogue advancement, choice selection, Save & Exit / Continue Story, manual save/load, story settings return, Escape return
- `e2e/challenge-session.spec.ts` — challenge type selection, answering, scoring, back navigation
- `e2e/navigation.spec.ts` — all menu entries reachable, keyboard nav, empty states, achievements display
- `e2e/review-writing.spec.ts` — review empty state, writing submission, keyboard shortcuts, menu return

### CI/CD
- `.github/workflows/ci.yml` — GitHub Actions: Ubuntu `npm ci`, type-check, Vitest, content validation, Playwright Chromium E2E + Windows `electron:verify` desktop smoke
- Triggers on push to `main` and pull requests targeting `main`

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
  vocabulary/   tem4-core-batch{1-40}.json  (4000 words, 12 themes, D1-5, Zod-validated)
  grammar/      questions.json + advanced-grammar.json + grammar-contextual.json
                + grammar-contextual-02.json + grammar-tricky-01.json + grammar-advanced-02.json
                (200 questions, D1-5)
  reading/      passages.json + passages-advanced.json + passages-intermediate.json
                + passages-advanced-02.json (20 passages)
                + questions.json + questions-advanced.json + questions-intermediate.json
                + questions-advanced-02.json
  story/        chapter-01 through chapter-08 + characters.json (8 chapters, 333 nodes, 3 endings)
  cloze/        cloze-grammar-01 through 04 + cloze-tense-01.json + cloze-connectors-01.json
                + cloze-multi-blank-01.json + cloze-vocab-01.json (120 questions, D1-5)
  writing/      sentence-rewrite-01.json + sentence-rewrite-02.json + situational-compose-01.json
                + opinion-writing-01.json + translation-rewrite-01.json (60 prompts, rewrite + compose)
  listening/    listening-01.json through listening-06.json (80 questions, D1-5)
```

Vocabulary themes (40 batches):
- Batch 1-5: TEM-4 core (500 words, D1-5)
- Batch 6-8: Daily life (300 words, D1-2)
- Batch 9-11: Academic/education (300 words, D2-3)
- Batch 12-14: Technology/innovation (300 words, D3-4)
- Batch 15-17: Society/culture (300 words, D2-3)
- Batch 18-20: Business/economics (300 words, D3-4)
- Batch 21-23: Environment/nature (300 words, D2-3)
- Batch 24-25: Health/medicine (200 words, D3-4)
- Batch 26-27: Arts/entertainment (200 words, D2-3)
- Batch 28: Psychology/emotions (100 words, D2-3)
- Batch 29-30: Politics/law (200 words, D4-5)
- Batch 31-32: Travel/geography (200 words, D2-3)
- Batch 33-34: Media/communication (200 words, D3-4)
- Batch 35-36: History/heritage (200 words, D3-4)
- Batch 37-38: Food/lifestyle (200 words, D1-2)
- Batch 39-40: Sports/general (200 words, D2-3)

Vocabulary JSON schema: `{ id, word, phonetic, partOfSpeech, definitionEn, definitionZh, examples[], collocations[], difficulty, tags[], source, chapterIds[] }`
Dialogue node schema: `{ id, text, characterId?, expression?, background?, nextNodeId?, choices?, triggerChallenge?, skillGate? }`
triggerChallenge types: grammar, reading, vocabulary, cloze, listening

## Keyboard Navigation

| Screen | Key | Action |
|--------|-----|--------|
| StoryScreen | Space/Enter | Advance dialogue |
| StoryScreen | Escape | Save & Exit to menu |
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

- 78 Vitest test files, 911 tests, all passing
- Key test areas: SM-2 algorithm, dialogue engine, story save/load routing, multi-slot story saves, story-to-SRS vocabulary capture, chapter vocabulary mapping and recap, chapter replay/listen mode, story visual asset fallback, story art file coverage, PNG structure checks, and size budgets, content loader, scoring (grammar, reading, vocab, cloze, writing, listening), quest system, quest reward progress, shared XP level curve, card seeder, registries, audio, speechService, schemas, adaptive difficulty, achievement checker, stats dashboard including listening accuracy, chapter 4-8 content validation, expanded writing/listening/cloze/vocabulary content validation, useContent hook coverage, ProgressHeader, ChallengeSummary, useChallengeFlow, formatTime
- E2E: 4 Playwright spec files, 31 tests, covering story, Save & Exit / Continue Story, manual save/load, story settings return, challenges, navigation, review, and writing
- Run `npm run check:all` before every commit
- For user-visible desktop changes, do not stop at `npm run check:all`: either give explicit manual test steps to validate the changed flow, or rebuild the Windows package. For Electron runtime, packaging, navigation, scroll, or other packaged-app behavior changes, prefer `npm run electron:verify` and report the output artifact paths.

## Known Limitations

- BGM uses programmatic Web Audio API synthesis (no audio files); Howler.js fallback available if files are added
- Database layer uses sql.js (SQLite WASM) but repository layer is minimal
- Writing scorer uses simple keyword matching (no NLP)
- E2E tests require dev server running (auto-started by Playwright config)
- CI E2E coverage is Chromium-only
- Listening uses SpeechSynthesis API (requires browser support, quality varies by device)
