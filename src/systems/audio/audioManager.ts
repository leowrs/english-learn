/**
 * Audio manager — singleton managing BGM and SFX playback.
 * Uses Howler.js for BGM (when audio files exist) and Web Audio API for programmatic SFX.
 * Listens to settingsStore for volume changes.
 */

import { Howl, Howler } from 'howler';
import { useSettingsStore } from '../../stores/settingsStore';
import { resolveAssetUrl } from '../../utils/resolveAssetUrl';
import type { BgmKey, SfxKey } from './audioKeys';
import { BGM_KEYS, SFX_KEYS } from './audioKeys';
import {
  resumeAudioContext,
  playPageTurn,
  playChoiceSelect,
  playCorrect,
  playIncorrect,
  playLevelUp,
  playButtonClick,
  playChallengeStart,
  playChallengeComplete,
  playCardReveal,
  playAchievementUnlock,
  playSaveSlot,
  playQuestReward,
  stopProgrammaticSfx,
} from './programmaticSfx';
import {
  startProgrammaticBgm,
  stopProgrammaticBgm,
  updateProgrammaticBgmVolume,
  type BgmTrack,
} from './programmaticBgm';
import {
  getBgmAudioSources,
  getProgrammaticBgmTrack,
  getSfxAudioSources,
} from './audioAssets';

/** Map BGM keys to programmatic track names */
const BGM_TRACK_MAP: Record<BgmKey, BgmTrack> = {
  [BGM_KEYS.MAIN_MENU]: 'main-menu',
  [BGM_KEYS.STORY]: 'story',
  [BGM_KEYS.CHALLENGE]: 'challenge',
  [BGM_KEYS.REVIEW]: 'review',
};

/** SFX handler mapping */
const SFX_HANDLERS: Partial<Record<SfxKey, (volume: number) => void>> = {
  [SFX_KEYS.PAGE_TURN]: playPageTurn,
  [SFX_KEYS.CHOICE_SELECT]: playChoiceSelect,
  [SFX_KEYS.CORRECT]: playCorrect,
  [SFX_KEYS.INCORRECT]: playIncorrect,
  [SFX_KEYS.LEVEL_UP]: playLevelUp,
  [SFX_KEYS.BUTTON_CLICK]: playButtonClick,
  [SFX_KEYS.CHALLENGE_START]: playChallengeStart,
  [SFX_KEYS.CHALLENGE_COMPLETE]: playChallengeComplete,
  [SFX_KEYS.CARD_REVEAL]: playCardReveal,
  [SFX_KEYS.ACHIEVEMENT_UNLOCK]: playAchievementUnlock,
  [SFX_KEYS.SAVE_SLOT]: playSaveSlot,
  [SFX_KEYS.QUEST_REWARD]: playQuestReward,
};

interface AudioManagerState {
  readonly currentBgm: BgmKey | null;
  readonly bgmHowl: Howl | null;
  readonly isUnlocked: boolean;
  readonly pendingBgm: BgmKey | null;
}

let state: AudioManagerState = {
  currentBgm: null,
  bgmHowl: null,
  isUnlocked: false,
  pendingBgm: null,
};

const sfxHowls = new Map<SfxKey, Howl>();

function getSettings() {
  return useSettingsStore.getState();
}

function resolveAudioSources(sources: readonly string[]): string[] {
  return sources.map((source) => resolveAssetUrl(source));
}

/** Unlock audio playback after first user interaction. */
export function unlockAudio(): void {
  if (state.isUnlocked) return;
  resumeAudioContext();
  state = { ...state, isUnlocked: true };
  if (state.pendingBgm) {
    startBgmPlayback(state.pendingBgm);
  }
}

/** Play background music by key. Skips if same BGM already playing. */
export function playBgm(key: BgmKey): void {
  if (!state.isUnlocked) {
    state = { ...state, pendingBgm: key };
    return;
  }

  startBgmPlayback(key);
}

function playProgrammaticBgm(key: BgmKey, volume: number): void {
  const track = getProgrammaticBgmTrack(key) ?? BGM_TRACK_MAP[key];
  if (!track) return;

  startProgrammaticBgm(track, volume);
  state = { ...state, currentBgm: key, bgmHowl: null, pendingBgm: null };
}

function startBgmPlayback(key: BgmKey): void {
  if (state.currentBgm === key && state.bgmHowl?.playing()) return;
  if (state.currentBgm === key && !state.bgmHowl) return; // programmatic BGM already active

  stopBgm({ clearPending: false });

  const sources = getBgmAudioSources(key);
  const { musicVolume } = getSettings();
  if (sources.length === 0) {
    playProgrammaticBgm(key, musicVolume);
    return;
  }

  const howl = new Howl({
    src: resolveAudioSources(sources),
    loop: true,
    volume: musicVolume,
    onloaderror: () => {
      if (state.currentBgm === key && state.bgmHowl === howl) {
        howl.unload();
        playProgrammaticBgm(key, getSettings().musicVolume);
      }
    },
    onplayerror: () => {
      howl.once('unlock', () => {
        if (state.currentBgm === key && state.bgmHowl === howl) {
          howl.play();
        }
      });
    },
  });

  howl.play();
  state = { ...state, currentBgm: key, bgmHowl: howl, pendingBgm: null };
}

/** Stop current BGM. */
export function stopBgm(options: { readonly clearPending?: boolean } = {}): void {
  const clearPending = options.clearPending ?? true;

  if (state.bgmHowl) {
    state.bgmHowl.fade(state.bgmHowl.volume(), 0, 500);
    const oldHowl = state.bgmHowl;
    setTimeout(() => {
      oldHowl.stop();
      oldHowl.unload();
    }, 600);
  }
  stopProgrammaticBgm();
  state = {
    ...state,
    currentBgm: null,
    bgmHowl: null,
    pendingBgm: clearPending ? null : state.pendingBgm,
  };
}

/** Play a sound effect by key. */
export function playSfx(key: SfxKey): void {
  if (!state.isUnlocked) return;

  const { sfxVolume } = getSettings();
  if (sfxVolume <= 0) return;

  const howl = getSfxHowl(key);
  if (howl) {
    howl.volume(sfxVolume);
    howl.play();
    return;
  }

  playProgrammaticSfx(key, sfxVolume);
}

function getSfxHowl(key: SfxKey): Howl | null {
  const cached = sfxHowls.get(key);
  if (cached) return cached;

  const sources = getSfxAudioSources(key);
  if (sources.length === 0) return null;

  const howl = new Howl({
    src: resolveAudioSources(sources),
    volume: getSettings().sfxVolume,
    onloaderror: () => {
      sfxHowls.delete(key);
      playProgrammaticSfx(key, getSettings().sfxVolume);
    },
    onplayerror: () => {
      playProgrammaticSfx(key, getSettings().sfxVolume);
    },
  });
  sfxHowls.set(key, howl);
  return howl;
}

function playProgrammaticSfx(key: SfxKey, volume: number): void {
  const handler = SFX_HANDLERS[key];
  if (handler) handler(volume);
}

export function stopSfx(): void {
  for (const howl of sfxHowls.values()) {
    howl.stop();
  }
  stopProgrammaticSfx();
}

/** Update BGM volume in real-time. Called when settings change. */
export function updateBgmVolume(volume: number): void {
  if (state.bgmHowl) {
    state.bgmHowl.volume(volume);
  }
  updateProgrammaticBgmVolume(volume);
}

/** Set global volume via Howler (affects all Howl instances). */
export function setGlobalVolume(volume: number): void {
  Howler.volume(volume);
}

/** Subscribe to settings store volume changes. */
export function initAudioManager(): () => void {
  const unsubscribe = useSettingsStore.subscribe((newState, prevState) => {
    if (newState.musicVolume !== prevState.musicVolume) {
      updateBgmVolume(newState.musicVolume);
    }
  });

  return unsubscribe;
}
