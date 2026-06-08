/**
 * Audio manager — singleton managing BGM and SFX playback.
 * Uses Howler.js for BGM (when audio files exist) and Web Audio API for programmatic SFX.
 * Listens to settingsStore for volume changes.
 */

import { Howl, Howler } from 'howler';
import { useSettingsStore } from '../../stores/settingsStore';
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
  stopProgrammaticSfx,
} from './programmaticSfx';
import {
  startProgrammaticBgm,
  stopProgrammaticBgm,
  updateProgrammaticBgmVolume,
  type BgmTrack,
} from './programmaticBgm';

/** BGM file mapping — empty until real audio files are added */
const BGM_FILES: Partial<Record<BgmKey, string>> = {
  // [BGM_KEYS.MAIN_MENU]: '/assets/music/main-menu.mp3',
  // [BGM_KEYS.STORY]: '/assets/music/story.mp3',
};

/** Map BGM keys to programmatic track names */
const BGM_TRACK_MAP: Record<BgmKey, BgmTrack> = {
  [BGM_KEYS.MAIN_MENU]: 'main-menu',
  [BGM_KEYS.STORY]: 'story',
  [BGM_KEYS.CHALLENGE]: 'challenge',
  [BGM_KEYS.REVIEW]: 'review',
};

/** SFX handler mapping */
const SFX_HANDLERS: Record<SfxKey, (volume: number) => void> = {
  [SFX_KEYS.PAGE_TURN]: playPageTurn,
  [SFX_KEYS.CHOICE_SELECT]: playChoiceSelect,
  [SFX_KEYS.CORRECT]: playCorrect,
  [SFX_KEYS.INCORRECT]: playIncorrect,
  [SFX_KEYS.LEVEL_UP]: playLevelUp,
  [SFX_KEYS.BUTTON_CLICK]: playButtonClick,
  [SFX_KEYS.CHALLENGE_START]: playChallengeStart,
  [SFX_KEYS.CHALLENGE_COMPLETE]: playChallengeComplete,
};

interface AudioManagerState {
  readonly currentBgm: BgmKey | null;
  readonly bgmHowl: Howl | null;
  readonly isUnlocked: boolean;
}

let state: AudioManagerState = {
  currentBgm: null,
  bgmHowl: null,
  isUnlocked: false,
};

function getSettings() {
  return useSettingsStore.getState();
}

/** Unlock audio playback after first user interaction. */
export function unlockAudio(): void {
  if (state.isUnlocked) return;
  resumeAudioContext();
  state = { ...state, isUnlocked: true };
}

/** Play background music by key. Skips if same BGM already playing. */
export function playBgm(key: BgmKey): void {
  if (state.currentBgm === key && state.bgmHowl?.playing()) return;
  if (state.currentBgm === key && !state.bgmHowl) return; // programmatic BGM already active

  stopBgm();

  const file = BGM_FILES[key];
  if (!file) {
    // Use programmatic BGM fallback
    const { musicVolume } = getSettings();
    const track = BGM_TRACK_MAP[key];
    if (track) {
      startProgrammaticBgm(track, musicVolume);
      state = { ...state, currentBgm: key, bgmHowl: null };
    }
    return;
  }

  const { musicVolume } = getSettings();
  const howl = new Howl({
    src: [file],
    loop: true,
    volume: musicVolume,
  });

  howl.play();
  state = { ...state, currentBgm: key, bgmHowl: howl };
}

/** Stop current BGM. */
export function stopBgm(): void {
  if (state.bgmHowl) {
    state.bgmHowl.fade(state.bgmHowl.volume(), 0, 500);
    const oldHowl = state.bgmHowl;
    setTimeout(() => {
      oldHowl.stop();
      oldHowl.unload();
    }, 600);
  }
  stopProgrammaticBgm();
  state = { ...state, currentBgm: null, bgmHowl: null };
}

/** Play a sound effect by key. */
export function playSfx(key: SfxKey): void {
  if (!state.isUnlocked) return;

  const { sfxVolume } = getSettings();
  if (sfxVolume <= 0) return;

  const handler = SFX_HANDLERS[key];
  if (handler) {
    handler(sfxVolume);
  }
}

export function stopSfx(): void {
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
