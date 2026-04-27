# Game System Gap Completion Plan

Updated: 2026-04-25

Goal: close the remaining product-loop gaps found in the game-system audit without broad rewrites.

## Scope

- Daily quests should progress from real learning actions and pay rewards once.
- Player XP and profile progress should use one level curve.
- Listening activity should appear in statistics.
- Story vocabulary should have chapter mappings and a post-chapter recap path.
- Completed chapters should expose a lightweight listen/replay surface.
- Verification must cover focused tests, content validation, and the full local gate.

## Tasks

- [x] Task 1: Close daily quest progress and reward loop.
  - Add a typed quest progress action that increments by quest type and returns newly earned XP.
  - Use it from challenge, story, and review flows.
  - Regenerate daily quests when the stored quests belong to an older date.
  - Tests: quest store, challenge flow, review/story integration where practical.

- [x] Task 2: Unify XP and level progress rules.
  - Make `playerStore` and `ProfileScreen` use the existing progression functions instead of fixed 500 XP bands.
  - Tests: player store level math and profile progress rendering.

- [x] Task 3: Include listening in stats accuracy.
  - Add listening to the per-type stats list.
  - Test: listening history renders a Listening accuracy row.

- [x] Task 4: Add chapter vocabulary mapping and recap.
  - Populate `chapterIds` for vocabulary that appears in story text.
  - Capture mapped chapter vocabulary into SRS when a chapter completes.
  - Show a chapter recap before returning to menu.
  - Tests: content mapping coverage and StoryScreen chapter-complete behavior.

- [x] Task 5: Add completed chapter listen/replay surface.
  - Let completed chapters open in a replay/listen mode from chapter select.
  - Use existing speech service for sentence playback.
  - Tests: chapter select action and replay surface smoke.

- [x] Task 6: Final verification and docs sync.
  - Run focused tests for changed areas.
  - Run `npm run validate`, `npm run test:coverage`, `npm run check:all`, and packaged smoke if the existing package remains usable.
  - Update this plan and project docs with final status.

## Verification

- Focused changed-area regression: 10 files / 42 tests passed.
- `npm run validate`: passed; vocabulary 4000 / grammar 200 / reading 20 / story 333 nodes / cloze 120 / writing 60 / listening 80.
- `npm run test:coverage`: 78 files / 911 tests passed; Statements 67.13% / Branches 53.42% / Functions 70.31% / Lines 67.25%.
- `npm run check:all`: passed; typecheck, 78 Vitest files / 911 tests, content validation, and 31 Playwright E2E tests.
- `npm run electron:verify`: passed; Windows package rebuilt and packaged Electron smoke test passed.
