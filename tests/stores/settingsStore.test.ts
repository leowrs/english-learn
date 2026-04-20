import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from '../../src/stores/settingsStore';

type SettingsPersistedState = {
  readonly musicVolume: number;
  readonly sfxVolume: number;
  readonly textSpeed: 'slow' | 'normal' | 'fast' | 'instant';
  readonly language: 'zh' | 'en';
  readonly dailyNewWordLimit: number;
  readonly autoPlayDialogue: boolean;
};

const initialState = useSettingsStore.getState();

function resetSettingsStore(): void {
  useSettingsStore.setState({
    musicVolume: initialState.musicVolume,
    sfxVolume: initialState.sfxVolume,
    textSpeed: initialState.textSpeed,
    language: initialState.language,
    dailyNewWordLimit: initialState.dailyNewWordLimit,
    autoPlayDialogue: initialState.autoPlayDialogue,
  });
}

function readPersistedSettingsState(): SettingsPersistedState {
  const raw = localStorage.getItem('wkc-settings-store');
  expect(raw).not.toBeNull();

  const parsed = JSON.parse(raw ?? 'null') as {
    readonly state?: SettingsPersistedState;
  } | null;

  expect(parsed?.state).toBeDefined();
  return parsed!.state!;
}

beforeEach(() => {
  resetSettingsStore();
  localStorage.clear();
});

describe('useSettingsStore', () => {
  it('clamps volume and word limit settings', () => {
    const store = useSettingsStore.getState();

    store.setMusicVolume(1.5);
    store.setSfxVolume(-0.25);
    store.setDailyNewWordLimit(100);

    const state = useSettingsStore.getState();
    expect(state.musicVolume).toBe(1);
    expect(state.sfxVolume).toBe(0);
    expect(state.dailyNewWordLimit).toBe(50);
  });

  it('updates language, text speed, and autoplay settings', () => {
    const store = useSettingsStore.getState();

    store.setLanguage('en');
    store.setTextSpeed('fast');
    store.setAutoPlayDialogue(true);

    const state = useSettingsStore.getState();
    expect(state.language).toBe('en');
    expect(state.textSpeed).toBe('fast');
    expect(state.autoPlayDialogue).toBe(true);
  });

  it('persists the full settings state to localStorage', () => {
    const store = useSettingsStore.getState();

    store.setMusicVolume(0.25);
    store.setSfxVolume(0.4);
    store.setLanguage('en');
    store.setTextSpeed('instant');
    store.setDailyNewWordLimit(8);
    store.setAutoPlayDialogue(true);

    const persisted = readPersistedSettingsState();
    expect(persisted).toEqual({
      musicVolume: 0.25,
      sfxVolume: 0.4,
      textSpeed: 'instant',
      language: 'en',
      dailyNewWordLimit: 8,
      autoPlayDialogue: true,
    });
  });
});
