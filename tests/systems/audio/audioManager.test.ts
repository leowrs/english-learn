import { describe, it, expect, vi, beforeEach } from 'vitest';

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
} from '../../../src/systems/audio/audioManager';

describe('audioManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('unlockAudio does not throw', () => {
    expect(() => unlockAudio()).not.toThrow();
  });

  it('playSfx does not throw for valid keys', () => {
    unlockAudio();
    expect(() => playSfx('page-turn')).not.toThrow();
    expect(() => playSfx('choice-select')).not.toThrow();
    expect(() => playSfx('correct')).not.toThrow();
    expect(() => playSfx('incorrect')).not.toThrow();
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
});
