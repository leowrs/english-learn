import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BGM_KEYS, SFX_KEYS } from '../../../src/systems/audio/audioKeys';
import type { SfxKey } from '../../../src/systems/audio/audioKeys';
import {
  buildPublicAudioManifest,
  getCanonicalBgmAudioAssets,
  getCanonicalSfxAudioAssets,
  getBgmAudioSources,
  getProgrammaticBgmTrack,
  getProgrammaticSfxFallbackKeys,
  getSfxAudioSources,
} from '../../../src/systems/audio/audioAssets';
import { resolveAssetUrl } from '../../../src/utils/resolveAssetUrl';

const audioMocks = vi.hoisted(() => ({
  resumeAudioContext: vi.fn(),
  playPageTurn: vi.fn(),
  playChoiceSelect: vi.fn(),
  playCorrect: vi.fn(),
  playIncorrect: vi.fn(),
  playLevelUp: vi.fn(),
  playButtonClick: vi.fn(),
  playChallengeStart: vi.fn(),
  playChallengeComplete: vi.fn(),
  playCardReveal: vi.fn(),
  playAchievementUnlock: vi.fn(),
  playSaveSlot: vi.fn(),
  playQuestReward: vi.fn(),
  stopProgrammaticSfx: vi.fn(),
  startProgrammaticBgm: vi.fn(),
  stopProgrammaticBgm: vi.fn(),
  updateProgrammaticBgmVolume: vi.fn(),
  howlPlay: vi.fn(),
  howlStop: vi.fn(),
  howlVolume: vi.fn(),
  howlFade: vi.fn(),
  howlUnload: vi.fn(),
  howlPlaying: vi.fn().mockReturnValue(false),
  howlOnce: vi.fn(),
  howlerVolume: vi.fn(),
  howlOptions: [] as unknown[],
}));

const sfxHandlerMocks = {
  [SFX_KEYS.PAGE_TURN]: audioMocks.playPageTurn,
  [SFX_KEYS.CHOICE_SELECT]: audioMocks.playChoiceSelect,
  [SFX_KEYS.CORRECT]: audioMocks.playCorrect,
  [SFX_KEYS.INCORRECT]: audioMocks.playIncorrect,
  [SFX_KEYS.LEVEL_UP]: audioMocks.playLevelUp,
  [SFX_KEYS.BUTTON_CLICK]: audioMocks.playButtonClick,
  [SFX_KEYS.CHALLENGE_START]: audioMocks.playChallengeStart,
  [SFX_KEYS.CHALLENGE_COMPLETE]: audioMocks.playChallengeComplete,
  [SFX_KEYS.CARD_REVEAL]: audioMocks.playCardReveal,
  [SFX_KEYS.ACHIEVEMENT_UNLOCK]: audioMocks.playAchievementUnlock,
  [SFX_KEYS.SAVE_SLOT]: audioMocks.playSaveSlot,
  [SFX_KEYS.QUEST_REWARD]: audioMocks.playQuestReward,
} satisfies Record<SfxKey, typeof audioMocks.playPageTurn>;

vi.mock('../../../src/systems/audio/programmaticSfx', () => ({
  resumeAudioContext: audioMocks.resumeAudioContext,
  playPageTurn: audioMocks.playPageTurn,
  playChoiceSelect: audioMocks.playChoiceSelect,
  playCorrect: audioMocks.playCorrect,
  playIncorrect: audioMocks.playIncorrect,
  playLevelUp: audioMocks.playLevelUp,
  playButtonClick: audioMocks.playButtonClick,
  playChallengeStart: audioMocks.playChallengeStart,
  playChallengeComplete: audioMocks.playChallengeComplete,
  playCardReveal: audioMocks.playCardReveal,
  playAchievementUnlock: audioMocks.playAchievementUnlock,
  playSaveSlot: audioMocks.playSaveSlot,
  playQuestReward: audioMocks.playQuestReward,
  stopProgrammaticSfx: audioMocks.stopProgrammaticSfx,
}));

vi.mock('../../../src/systems/audio/programmaticBgm', () => ({
  startProgrammaticBgm: audioMocks.startProgrammaticBgm,
  stopProgrammaticBgm: audioMocks.stopProgrammaticBgm,
  updateProgrammaticBgmVolume: audioMocks.updateProgrammaticBgmVolume,
}));

// Mock howler module
vi.mock('howler', () => ({
  Howl: vi.fn().mockImplementation(function mockHowl(options: unknown) {
    audioMocks.howlOptions.push(options);
    return {
    play: audioMocks.howlPlay,
    stop: audioMocks.howlStop,
    volume: audioMocks.howlVolume,
    fade: audioMocks.howlFade,
    unload: audioMocks.howlUnload,
    playing: audioMocks.howlPlaying,
    once: audioMocks.howlOnce,
    };
  }),
  Howler: {
    volume: audioMocks.howlerVolume,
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

async function loadAudioManager() {
  return import('../../../src/systems/audio/audioManager');
}

function resolvePublicAsset(assetPath: string): string {
  const normalizedPath = assetPath.startsWith('./') ? assetPath.slice(2) : assetPath;
  return resolve(__dirname, '../../../public', normalizedPath);
}

function resolvePublicAudioManifestAsset(assetPath: string): string {
  const normalizedPath = assetPath.startsWith('./') ? assetPath.slice(2) : assetPath;
  return resolve(__dirname, '../../../public/assets/audio', normalizedPath);
}

describe('audioManager', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    audioMocks.howlOptions = [];
    audioMocks.howlPlaying.mockReturnValue(false);
  });

  it('unlockAudio does not throw', async () => {
    const { unlockAudio } = await loadAudioManager();

    expect(() => unlockAudio()).not.toThrow();
  });

  it('playSfx uses real keys without falling through to missing handlers', async () => {
    const { unlockAudio, playSfx } = await loadAudioManager();
    const { Howl } = await import('howler');

    unlockAudio();
    expect(() => playSfx(SFX_KEYS.PAGE_TURN)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.CHOICE_SELECT)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.CORRECT)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.INCORRECT)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.CARD_REVEAL)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.ACHIEVEMENT_UNLOCK)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.SAVE_SLOT)).not.toThrow();
    expect(() => playSfx(SFX_KEYS.QUEST_REWARD)).not.toThrow();

    expect(Howl).toHaveBeenCalled();
    expect(audioMocks.playPageTurn).not.toHaveBeenCalled();
    expect(audioMocks.playChoiceSelect).not.toHaveBeenCalled();
    expect(audioMocks.playCorrect).not.toHaveBeenCalled();
    expect(audioMocks.playIncorrect).not.toHaveBeenCalled();
  });

  it('setGlobalVolume calls Howler.volume', async () => {
    const { setGlobalVolume } = await loadAudioManager();
    const { Howler } = await import('howler');

    setGlobalVolume(0.5);
    expect(Howler.volume).toHaveBeenCalledWith(0.5);
  });

  it('initAudioManager returns a function', async () => {
    const { initAudioManager } = await loadAudioManager();

    const unsubscribe = initAudioManager();
    expect(typeof unsubscribe).toBe('function');
  });

  it('initAudioManager unsubscribe does not throw', async () => {
    const { initAudioManager } = await loadAudioManager();

    const unsubscribe = initAudioManager();
    expect(() => unsubscribe()).not.toThrow();
  });

  it('uses packaged BGM files before falling back to programmatic music', async () => {
    const { unlockAudio, playBgm } = await loadAudioManager();
    const { Howl } = await import('howler');

    unlockAudio();
    playBgm('bgm-main-menu');

    expect(Howl).toHaveBeenCalledWith(expect.objectContaining({
      src: [resolveAssetUrl('./assets/audio/bgm/main-menu.mp3')],
      loop: true,
      volume: 0.7,
    }));
    expect(audioMocks.startProgrammaticBgm).not.toHaveBeenCalled();
  });

  it('falls back to programmatic BGM when a packaged BGM file fails to load', async () => {
    const { unlockAudio, playBgm } = await loadAudioManager();

    unlockAudio();
    playBgm('bgm-story');

    const options = audioMocks.howlOptions[0] as {
      readonly onloaderror?: () => void;
    };
    options.onloaderror?.();

    expect(audioMocks.howlUnload).toHaveBeenCalled();
    expect(audioMocks.startProgrammaticBgm).toHaveBeenCalledWith('story', 0.7);
  });

  it('does not fall back to a hardcoded BGM track when canonical metadata has none', async () => {
    vi.doMock('../../../src/systems/audio/audioAssets', () => ({
      getBgmAudioSources: vi.fn(() => []),
      getProgrammaticBgmTrack: vi.fn(() => null),
      getSfxAudioSources: vi.fn(() => []),
    }));

    try {
      const { unlockAudio, playBgm } = await loadAudioManager();

      unlockAudio();
      playBgm(BGM_KEYS.MAIN_MENU);

      expect(audioMocks.startProgrammaticBgm).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock('../../../src/systems/audio/audioAssets');
    }
  });

  it('plays packaged SFX files for interaction feedback', async () => {
    const { unlockAudio, playSfx } = await loadAudioManager();
    const { Howl } = await import('howler');

    unlockAudio();
    playSfx('sfx-correct');

    expect(Howl).toHaveBeenCalledWith(expect.objectContaining({
      src: [resolveAssetUrl('./assets/audio/sfx/correct.wav')],
      volume: 0.8,
    }));
    expect(audioMocks.playCorrect).not.toHaveBeenCalled();
  });

  it('maps expanded SFX keys to packaged files', async () => {
    const { unlockAudio, playSfx } = await loadAudioManager();
    const { Howl } = await import('howler');

    unlockAudio();
    playSfx(SFX_KEYS.CARD_REVEAL);

    expect(Howl).toHaveBeenCalledWith(expect.objectContaining({
      src: [resolveAssetUrl('./assets/audio/sfx/card-reveal.wav')],
      volume: 0.8,
    }));
  });

  it('falls back to programmatic SFX when a packaged SFX file fails to play', async () => {
    const { unlockAudio, playSfx } = await loadAudioManager();

    unlockAudio();
    playSfx('sfx-incorrect');

    const options = audioMocks.howlOptions[0] as {
      readonly onplayerror?: () => void;
    };
    options.onplayerror?.();

    expect(audioMocks.playIncorrect).toHaveBeenCalledWith(0.8);
  });

  it('falls back to programmatic SFX for expanded feedback keys', async () => {
    const { unlockAudio, playSfx } = await loadAudioManager();

    unlockAudio();
    playSfx(SFX_KEYS.CARD_REVEAL);

    const options = audioMocks.howlOptions[0] as {
      readonly onplayerror?: () => void;
    };
    options.onplayerror?.();

    expect(audioMocks.playCardReveal).toHaveBeenCalledWith(0.8);
  });

  it('stops cached packaged SFX and pending programmatic SFX', async () => {
    const { unlockAudio, playSfx, stopSfx } = await loadAudioManager();

    unlockAudio();
    playSfx('sfx-correct');
    stopSfx();

    expect(audioMocks.howlStop).toHaveBeenCalled();
    expect(audioMocks.stopProgrammaticSfx).toHaveBeenCalledTimes(1);
  });

  it('keeps the public audio manifest in sync with canonical runtime metadata', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(__dirname, '../../../public/assets/audio/manifest.json'), 'utf-8'),
    );

    expect(manifest).toEqual(buildPublicAudioManifest({ includeBgm: false }));
  });

  it('keeps canonical audio metadata keyed exactly to the runtime audio constants', () => {
    expect(getCanonicalBgmAudioAssets().map((asset) => asset.key).sort()).toEqual(
      Object.values(BGM_KEYS).sort(),
    );
    expect(getCanonicalSfxAudioAssets().map((asset) => asset.key).sort()).toEqual(
      Object.values(SFX_KEYS).sort(),
    );
  });

  it('points every runtime BGM and SFX source at a non-empty public file', () => {
    const runtimeSources = [
      ...Object.values(BGM_KEYS).flatMap((key) => getBgmAudioSources(key)),
      ...Object.values(SFX_KEYS).flatMap((key) => getSfxAudioSources(key)),
    ];

    expect(runtimeSources.length).toBeGreaterThan(0);

    for (const assetPath of runtimeSources) {
      const filePath = resolvePublicAsset(assetPath);
      expect(existsSync(filePath), `${assetPath} should exist`).toBe(true);
      expect(statSync(filePath).size, `${assetPath} should not be empty`).toBeGreaterThan(0);
    }
  });

  it('points every public audio manifest entry at a non-empty packaged file', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(__dirname, '../../../public/assets/audio/manifest.json'), 'utf-8'),
    ) as ReturnType<typeof buildPublicAudioManifest>;
    const manifestSources = [
      ...manifest.bgm.map((entry) => entry.file),
      ...manifest.sfx.map((entry) => entry.file),
    ];

    expect(manifestSources.length).toBeGreaterThan(0);

    for (const assetPath of manifestSources) {
      const filePath = resolvePublicAudioManifestAsset(assetPath);
      expect(existsSync(filePath), `${assetPath} should exist`).toBe(true);
      expect(statSync(filePath).size, `${assetPath} should not be empty`).toBeGreaterThan(0);
    }
  });

  it('keeps every BGM key backed by both a packaged file and a canonical programmatic fallback', () => {
    for (const key of Object.values(BGM_KEYS)) {
      expect(getBgmAudioSources(key), `${key} should have a packaged file`).not.toHaveLength(0);
      expect(getProgrammaticBgmTrack(key), `${key} should have a programmatic fallback`).not.toBeNull();
    }
  });

  it('keeps every SFX key backed by both a packaged file and a programmatic fallback', () => {
    const fallbackKeys = new Set(getProgrammaticSfxFallbackKeys());

    for (const key of Object.values(SFX_KEYS)) {
      expect(getSfxAudioSources(key), `${key} should have a packaged file`).not.toHaveLength(0);
      expect(fallbackKeys.has(key), `${key} should have a fallback handler`).toBe(true);
    }
  });

  it('routes every SFX fallback key to a real programmatic handler', async () => {
    const { unlockAudio, playSfx } = await loadAudioManager();
    const fallbackKeys = getProgrammaticSfxFallbackKeys();

    unlockAudio();

    fallbackKeys.forEach((key, index) => {
      playSfx(key);
      const options = audioMocks.howlOptions[index] as {
        readonly onplayerror?: () => void;
      };

      options.onplayerror?.();
      expect(sfxHandlerMocks[key], `${key} should call its programmatic fallback`).toHaveBeenCalledWith(0.8);
    });
  });
});
