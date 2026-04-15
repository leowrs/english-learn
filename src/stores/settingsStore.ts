import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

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

export const useSettingsStore = create<SettingsStoreState & SettingsStoreActions>()(
  persist(
  (set) => ({
  musicVolume: 0.7,
  sfxVolume: 0.8,
  textSpeed: 'normal',
  language: 'zh',
  dailyNewWordLimit: 20,
  autoPlayDialogue: false,

  setMusicVolume: (volume) => set({ musicVolume: Math.max(0, Math.min(1, volume)) }),
  setSfxVolume: (volume) => set({ sfxVolume: Math.max(0, Math.min(1, volume)) }),
  setTextSpeed: (speed) => set({ textSpeed: speed }),
  setLanguage: (lang) => set({ language: lang }),
  setDailyNewWordLimit: (limit) => set({ dailyNewWordLimit: Math.max(5, Math.min(50, limit)) }),
  setAutoPlayDialogue: (auto) => set({ autoPlayDialogue: auto }),
}),
    {
      name: 'wkc-settings-store',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
