import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  asBoolean,
  asNumber,
  clamp,
  createVersionedStorage,
  isRecord,
} from './persistUtils';

interface SettingsStoreState {
  readonly musicVolume: number;
  readonly sfxVolume: number;
  readonly textSpeed: 'slow' | 'normal' | 'fast' | 'instant';
  readonly language: 'zh' | 'en';
  readonly dailyNewWordLimit: number;
  readonly autoPlayDialogue: boolean;
}

interface SettingsStoreActions {
  readonly setMusicVolume: (volume: number) => void;
  readonly setSfxVolume: (volume: number) => void;
  readonly setTextSpeed: (speed: SettingsStoreState['textSpeed']) => void;
  readonly setLanguage: (lang: SettingsStoreState['language']) => void;
  readonly setDailyNewWordLimit: (limit: number) => void;
  readonly setAutoPlayDialogue: (auto: boolean) => void;
}

type SettingsStore = SettingsStoreState & SettingsStoreActions;
type SettingsPersistedState = SettingsStoreState;

const SETTINGS_STORE_VERSION = 1;
const DEFAULT_SETTINGS_STATE: SettingsPersistedState = {
  musicVolume: 0.7,
  sfxVolume: 0.8,
  textSpeed: 'normal',
  language: 'zh',
  dailyNewWordLimit: 20,
  autoPlayDialogue: false,
};

function normalizeTextSpeed(value: unknown): SettingsStoreState['textSpeed'] {
  switch (value) {
    case 'slow':
    case 'normal':
    case 'fast':
    case 'instant':
      return value;
    default:
      return DEFAULT_SETTINGS_STATE.textSpeed;
  }
}

function normalizeLanguage(value: unknown): SettingsStoreState['language'] {
  switch (value) {
    case 'zh':
    case 'en':
      return value;
    default:
      return DEFAULT_SETTINGS_STATE.language;
  }
}

function normalizeSettingsPersistedState(value: unknown): SettingsPersistedState {
  if (!isRecord(value)) {
    return DEFAULT_SETTINGS_STATE;
  }

  return {
    musicVolume: clamp(asNumber(value.musicVolume, DEFAULT_SETTINGS_STATE.musicVolume), 0, 1),
    sfxVolume: clamp(asNumber(value.sfxVolume, DEFAULT_SETTINGS_STATE.sfxVolume), 0, 1),
    textSpeed: normalizeTextSpeed(value.textSpeed),
    language: normalizeLanguage(value.language),
    dailyNewWordLimit: clamp(Math.floor(asNumber(value.dailyNewWordLimit, DEFAULT_SETTINGS_STATE.dailyNewWordLimit)), 5, 50),
    autoPlayDialogue: asBoolean(value.autoPlayDialogue, DEFAULT_SETTINGS_STATE.autoPlayDialogue),
  };
}

function mergeSettingsState(
  persistedState: unknown,
  currentState: SettingsStore,
): SettingsStore {
  return {
    ...currentState,
    ...normalizeSettingsPersistedState(persistedState),
  };
}

export const useSettingsStore = create<SettingsStoreState & SettingsStoreActions>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS_STATE,

      setMusicVolume: (volume) => set({ musicVolume: clamp(volume, 0, 1) }),
      setSfxVolume: (volume) => set({ sfxVolume: clamp(volume, 0, 1) }),
      setTextSpeed: (speed) => set({ textSpeed: speed }),
      setLanguage: (lang) => set({ language: lang }),
      setDailyNewWordLimit: (limit) => set({ dailyNewWordLimit: clamp(limit, 5, 50) }),
      setAutoPlayDialogue: (auto) => set({ autoPlayDialogue: auto }),
    }),
    {
      name: 'wkc-settings-store',
      version: SETTINGS_STORE_VERSION,
      storage: createVersionedStorage<SettingsPersistedState>(),
      migrate: (persistedState) => normalizeSettingsPersistedState(persistedState),
      merge: (persistedState, currentState) => mergeSettingsState(persistedState, currentState),
    },
  ),
);
