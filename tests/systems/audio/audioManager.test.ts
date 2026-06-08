import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SFX_KEYS } from '../../../src/systems/audio/audioKeys';

// Mock programmaticSfx before importing audioManager
vi.mock('../../../src/systems/audio/programmaticSfx', () => ({
  resumeAudioContext: vi.fn(),
  playPageTurn: vi.fn(),
  playChoiceSelect: vi.fn(),
  playCorrect: vi.fn(),
  playIncorrect: vi.fn(),
  playLevelUp: vi.fn(),
  playButtonClick: vi.fn(),
  playChallengeStart: vi.fn(),
  playChallengeComplete: vi.fn(),
  stopProgrammaticSfx: vi.fn(),
}));

// Mock howler module
vi.mock('howler', () => ({
  Howl: vi.fn().mockImplementation(() => ({
    play: vi.fn(),
    stop: vi.fn(),
    volume: vi.fn(),
    fade: vi.fn(),
    unload: vi.fn(),
    playing: vi.fn().mockReturnValue(false),
  })),
  Howler: {
    volume: vi.fn(),
  },
}));

// Mock settingsStore - no top-level variables in factory
vi.mock('../../../src/stores/settingsStore', () => ({
  useSettingsStore: {
    getState: vi.fn().mockReturnValue({
      musicVolume: 0.7,
      sfxVolume: 0.8,
    }),
    subscribe: vi.fn().mockReturnValue(vi.fn()),
  },
}));

import {
  unlockAudio,
  playSfx,
  setGlobalVolume,
  initAudioManager,
  stopSfx,
} from '../../../src/systems/audio/audioManager';

describe('audioManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('unlockAudio does not throw', () => {
    expect(() => unlockAudio()).not.toThrow();
  });

  it('playSfx routes valid keys to their programmatic handlers', async () => {
    const programmaticSfx = await import('../../../src/systems/audio/programmaticSfx');

    unlockAudio();
    expect(() => playSfx(SFX_KEYS.PAGE_TURN)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.CHOICE_SELECT)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.CORRECT)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.INCORRECT)).not.toThrow();

    expect(programmaticSfx.playPageTurn).toHaveBeenCalledWith(0.8);
    expect(programmaticSfx.playChoiceSelect).toHaveBeenCalledWith(0.8);
    expect(programmaticSfx.playCorrect).toHaveBeenCalledWith(0.8);
    expect(programmaticSfx.playIncorrect).toHaveBeenCalledWith(0.8);
  });

  it('setGlobalVolume calls Howler.volume', async () => {
    const { Howler } = await import('howler');
    setGlobalVolume(0.5);
    expect(Howler.volume).toHaveBeenCalledWith(0.5);
  });

  it('initAudioManager returns a function', () => {
    const unsubscribe = initAudioManager();
    expect(typeof unsubscribe).toBe('function');
  });

  it('initAudioManager unsubscribe does not throw', () => {
    const unsubscribe = initAudioManager();
    expect(() => unsubscribe()).not.toThrow();
  });

  it('stops pending programmatic SFX', async () => {
    const programmaticSfx = await import('../../../src/systems/audio/programmaticSfx');

    stopSfx();
    expect(programmaticSfx.stopProgrammaticSfx).toHaveBeenCalledTimes(1);
  });
});
