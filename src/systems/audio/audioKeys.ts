/**
 * Audio key constants for BGM and SFX.
 */

export const BGM_KEYS = {
  MAIN_MENU: 'bgm-main-menu',
  STORY: 'bgm-story',
  CHALLENGE: 'bgm-challenge',
  REVIEW: 'bgm-review',
} as const;

export const SFX_KEYS = {
  PAGE_TURN: 'sfx-page-turn',
  CHOICE_SELECT: 'sfx-choice-select',
  CORRECT: 'sfx-correct',
  INCORRECT: 'sfx-incorrect',
  LEVEL_UP: 'sfx-level-up',
  BUTTON_CLICK: 'sfx-button-click',
  CHALLENGE_START: 'sfx-challenge-start',
  CHALLENGE_COMPLETE: 'sfx-challenge-complete',
  CARD_REVEAL: 'sfx-card-reveal',
  ACHIEVEMENT_UNLOCK: 'sfx-achievement-unlock',
  SAVE_SLOT: 'sfx-save-slot',
  QUEST_REWARD: 'sfx-quest-reward',
} as const;

export type BgmKey = (typeof BGM_KEYS)[keyof typeof BGM_KEYS];
export type SfxKey = (typeof SFX_KEYS)[keyof typeof SFX_KEYS];
