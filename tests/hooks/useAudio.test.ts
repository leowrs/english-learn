/**
 * useAudio hook tests.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, fireEvent } from '@testing-library/react';
import { useAudio } from '../../src/hooks/useAudio';

const {
  mockUnlockAudio,
  mockPlayBgm,
  mockStopBgm,
  mockPlaySfx,
  mockStopSfx,
  mockInitAudioManager,
  mockUnsubscribe,
} = vi.hoisted(() => {
  const mockUnsubscribe = vi.fn();
  return {
    mockUnlockAudio: vi.fn(),
    mockPlayBgm: vi.fn(),
    mockStopBgm: vi.fn(),
    mockPlaySfx: vi.fn(),
    mockStopSfx: vi.fn(),
    mockInitAudioManager: vi.fn(() => mockUnsubscribe),
    mockUnsubscribe,
  };
});

vi.mock('../../src/systems/audio/audioManager', () => ({
  unlockAudio: mockUnlockAudio,
  playBgm: mockPlayBgm,
  stopBgm: mockStopBgm,
  playSfx: mockPlaySfx,
  stopSfx: mockStopSfx,
  initAudioManager: mockInitAudioManager,
}));

describe('useAudio', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('subscribes to audio manager and unlocks on first interaction', () => {
    const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
    const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

    const { unmount } = renderHook(() => useAudio());

    expect(mockInitAudioManager).toHaveBeenCalledTimes(1);
    expect(addEventListenerSpy).toHaveBeenCalledWith('click', expect.any(Function));
    expect(addEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));

    fireEvent.click(document);
    expect(mockUnlockAudio).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: 'Enter' });
    expect(mockUnlockAudio).toHaveBeenCalledTimes(1);

    unmount();

    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
    expect(mockStopSfx).toHaveBeenCalledTimes(1);
    expect(mockStopBgm).toHaveBeenCalledTimes(1);
    expect(removeEventListenerSpy).toHaveBeenCalledWith('click', expect.any(Function));
    expect(removeEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  it('returns play and stop wrappers that forward to the audio manager', () => {
    const { result } = renderHook(() => useAudio());

    result.current.playBgm('bgm-story');
    result.current.stopBgm();
    result.current.playSfx('sfx-correct');

    expect(mockPlayBgm).toHaveBeenCalledWith('bgm-story');
    expect(mockStopBgm).toHaveBeenCalled();
    expect(mockPlaySfx).toHaveBeenCalledWith('sfx-correct');
  });
});
