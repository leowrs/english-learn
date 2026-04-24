# Competitive Language Learning Games Research

Generated: 2026-04-24

## Scope

This note compares current language-learning games and story-first learning products against The Word Keeper's Chronicle. The goal is not to clone a single product, but to identify mechanics that fit the existing visual-novel, TEM-4, SRS, and challenge architecture.

## Products Checked

| Product | Relevant mechanics | Source |
| --- | --- | --- |
| Terra Alia | RPG framing, quests, mystery progression, vocabulary used as combat/magic power, achievements. | https://store.steampowered.com/app/1183580/Terra_Alia_The_Language_Discovery_RPG/ |
| Lingo Legend | Card-battling RPG, quests, avatar gear, crafting/camp customization, topic-based words/phrases, spaced-repetition review. | https://mwm.ai/apps/lingo-legend-language-learning/1559557734 |
| Noun Town | Immersive world, location-based vocabulary, mini-games, speaking practice, automated spaced-repetition revision, teacher-facing progress data. | https://noun.town/education/ |
| Influent | 3D interactive environment, player-chosen vocabulary, native pronunciation, low-pressure exploration. | https://store.steampowered.com/app/274980/Influent/ |
| LangoPlay | English story chapters, short reinforcement tests after chapters, listen-and-repeat loop, level placement, saved cross-device progress. | https://langoplay.com/ |
| LangLandia | Long-session RPG loop with battles, quests, tournaments, beast growth, pronunciation/reading/conversation areas. | https://langlandia.app/ |
| LingoStories | Interactive graded stories, choices, optional translation, audio, microphone repeat support, word-order mini-game. | https://lingostories.org/?lang=en&story=park |
| Duolingo Adventures | Short scenario-based story episodes inside the lesson path; contextual feedback around real-world tasks. | https://blog.duolingo.com/adventures/ |
| Earthlingo | Open-world vocabulary capture, spatial context, robot battles, school plan with progress tooling. | https://earthlingo.io/ |
| Learn Japanese RPG: Hiragana Forbidden Speech | Narrative RPG where target-language dialogue increases as the player learns; includes grammar notes and battle drills. | https://store.steampowered.com/app/1114950/Learn_Japanese_RPG_Hiragana_Forbidden_Speech/ |

## Patterns Worth Reusing

1. **Story context should carry learning.** LangoPlay and LingoStories lean on graded story context instead of isolated drills. This matches the repo's strongest differentiator: chapters, characters, branching, and inline challenges.
2. **The game layer needs visible progression, not only scores.** Terra Alia, Lingo Legend, Noun Town, and LangLandia all make language progress visible through quests, powers, unlocked areas, pets/gear, or world changes.
3. **Review should be a return loop from story, not a separate chore.** Lingo Legend and Noun Town both use review/spaced repetition as part of the game economy. This repo already has SRS, but story-discovered vocabulary can be surfaced more deliberately.
4. **Audio repetition is a low-cost upgrade.** LangoPlay and LingoStories both reinforce chapters with listening/repeat affordances. The repo already has `speechService`, so chapter-level replay or sentence repeat can be added without new services.
5. **Visual immersion matters, but needs guardrails.** Terra Alia, Noun Town, Influent, and LangLandia all rely on strong worlds. For this repo, generated story art should keep improving while staying under desktop package budgets.
6. **Mastery can change the text itself.** Hiragana Forbidden Speech points toward a strong future mechanic for this repo: gradually reveal more advanced English phrasing in story dialogue as SRS and challenge mastery improve.

## Local Execution Decision

The current worktree already contained an unfinished story-art expansion: new late-story backgrounds, richer portrait expression mappings, and an art coverage test. Based on the research above, the first run finished and verified that visual immersion work, then added package-size and PNG-structure guardrails so future art expansion remains sustainable.

The follow-up run implemented the first reliable story-to-SRS bridge: vocabulary words that actually appear in an inline story vocabulary challenge are captured into the SRS queue with chapter/challenge/source context. The current vocabulary content has no non-empty `chapterIds`, so chapter-completion capture remains a future content-model task rather than a useful runtime path today.

## Next Product Increments

1. **Story vocabulary capture and recap after each chapter.** Phase 1 is done for inline vocabulary challenges; the next step is a recap surface and authored chapter-level vocabulary mapping.
2. **Adaptive story-language reveal for mastered words and grammar.** Borrow the Hiragana Forbidden Speech idea of letting mastery change how much target-language text appears directly inside the narrative.
3. **Chapter replay/listen mode.** Use existing story text and TTS as a lightweight LingoStories-style listening loop after chapter completion.
4. **In-world challenge wrappers.** Keep the current scorers, but frame grammar, cloze, vocabulary, listening, and writing tasks as academy actions: deciphering clues, repairing gates, debating rivals, or negotiating with NPCs.
