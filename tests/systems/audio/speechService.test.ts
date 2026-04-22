/**
 * Tests for speechService — unit tests for the speech synthesis wrapper.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type SpeechModule = typeof import('../../../src/systems/audio/speechService');

class MockSpeechSynthesisUtterance {
  public readonly text: string;
  public lang = '';
  public rate = 1;
  public voice: SpeechSynthesisVoice | null = null;
  public onend: (() => void) | null = null;
  public onerror: ((event: { error: string }) => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

async function loadSpeechModule(): Promise<SpeechModule> {
  vi.resetModules();
  return import('../../../src/systems/audio/speechService');
}

function installSpeechUtterance(): void {
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    value: MockSpeechSynthesisUtterance,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
    value: MockSpeechSynthesisUtterance,
    writable: true,
    configurable: true,
  });
}

beforeEach(() => {
  installSpeechUtterance();
});

afterEach(() => {
  vi.restoreAllMocks();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (window as any).speechSynthesis;
});

describe('speechService', () => {
  it('returns true when speechSynthesis exists', async () => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [],
        speak: vi.fn(),
        cancel: vi.fn(),
        addEventListener: vi.fn(),
      },
      writable: true,
      configurable: true,
    });

    const { isSupported } = await loadSpeechModule();
    expect(isSupported()).toBe(true);
  });

  it('returns false when speechSynthesis is missing', async () => {
    const { isSupported } = await loadSpeechModule();
    expect(isSupported()).toBe(false);
  });

  it('returns and filters available voices', async () => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [
          { lang: 'en-US', name: 'English' },
          { lang: 'zh-CN', name: 'Chinese' },
          { lang: 'en-GB', name: 'British' },
        ],
        speak: vi.fn(),
        cancel: vi.fn(),
        addEventListener: vi.fn(),
      },
      writable: true,
      configurable: true,
    });

    const { getVoices } = await loadSpeechModule();
    expect(getVoices()).toHaveLength(3);
    expect(getVoices('en')).toHaveLength(2);
    expect(getVoices('fr')).toHaveLength(0);
  });

  it('resolves immediately when speechSynthesis is unavailable', async () => {
    const { speak } = await loadSpeechModule();
    await expect(speak('test')).resolves.toBeUndefined();
  });

  it('waits for voiceschanged before speaking when voices load asynchronously', async () => {
    const voices: SpeechSynthesisVoice[] = [];
    let onVoicesChanged: (() => void) | null = null;
    const speakMock = vi.fn((utterance: MockSpeechSynthesisUtterance) => {
      utterance.onend?.();
    });

    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => voices,
        speak: speakMock,
        cancel: vi.fn(),
        addEventListener: vi.fn((event: string, listener: () => void) => {
          if (event === 'voiceschanged') {
            onVoicesChanged = listener;
          }
        }),
      },
      writable: true,
      configurable: true,
    });

    const { speak } = await loadSpeechModule();
    const speechPromise = speak('hello there', 'en-US', 0.8);

    expect(speakMock).not.toHaveBeenCalled();

    voices.push({ lang: 'en-US', name: 'Async English' } as SpeechSynthesisVoice);
    onVoicesChanged?.();

    await expect(speechPromise).resolves.toBeUndefined();

    expect(speakMock).toHaveBeenCalledTimes(1);
    const utterance = speakMock.mock.calls[0]![0] as MockSpeechSynthesisUtterance;
    expect(utterance.text).toBe('hello there');
    expect(utterance.lang).toBe('en-US');
    expect(utterance.rate).toBe(0.8);
    expect(utterance.voice).toEqual(voices[0]);
  });
});
