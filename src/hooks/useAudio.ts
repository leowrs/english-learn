/**
 * useAudio — React hook for audio playback.
 * Handles first-interaction unlock and provides play functions.
 */

import { useEffect, useRef, useCallback } from 'react';
import {
  unlockAudio,
  playBgm,
  stopBgm,
  playSfx,
  stopSfx,
  initAudioManager,
} from '../systems/audio/audioManager';
import type { BgmKey, SfxKey } from '../systems/audio/audioKeys';

/**
 * Hook that initializes audio and handles user-interaction unlock.
 * Returns play/stop functions for BGM and SFX.
 */
export function useAudio() {
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    unsubscribeRef.current = initAudioManager();

    const handleInteraction = () => {
      unlockAudio();
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('keydown', handleInteraction);
    };

    document.addEventListener('click', handleInteraction);
    document.addEventListener('keydown', handleInteraction);

    return () => {
      unsubscribeRef.current?.();
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('keydown', handleInteraction);
      stopSfx();
      stopBgm();
    };
  }, []);

  const playBgmFn = useCallback((key: BgmKey) => playBgm(key), []);
  const stopBgmFn = useCallback(() => stopBgm(), []);
  const playSfxFn = useCallback((key: SfxKey) => playSfx(key), []);

  return { playBgm: playBgmFn, stopBgm: stopBgmFn, playSfx: playSfxFn };
}
