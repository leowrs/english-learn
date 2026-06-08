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
  Reflect.deleteProperty(window, 'speechSynthesis');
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
    const listeners: Partial<Record<'voiceschanged', () => void>> = {};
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
            listeners.voiceschanged = listener;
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
    listeners.voiceschanged?.();

    await expect(speechPromise).resolves.toBeUndefined();

    expect(speakMock).toHaveBeenCalledTimes(1);
    const utterance = speakMock.mock.calls[0]![0] as MockSpeechSynthesisUtterance;
    expect(utterance.text).toBe('hello there');
    expect(utterance.lang).toBe('en-US');
    expect(utterance.rate).toBe(0.8);
    expect(utterance.voice).toEqual(voices[0]);
  });

  it('shares a single voiceschanged wait across concurrent speak calls', async () => {
    const voices: SpeechSynthesisVoice[] = [];
    const listeners: Array<() => void> = [];
    const speakMock = vi.fn((utterance: MockSpeechSynthesisUtterance) => {
      utterance.onend?.();
    });
    const addEventListenerMock = vi.fn((event: string, listener: () => void) => {
      if (event === 'voiceschanged') {
        listeners.push(listener);
      }
    });

    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => voices,
        speak: speakMock,
        cancel: vi.fn(),
        addEventListener: addEventListenerMock,
      },
      writable: true,
      configurable: true,
    });

    const { speak } = await loadSpeechModule();
    const firstSpeech = speak('first', 'en-US');
    const secondSpeech = speak('second', 'en-US');

    expect(speakMock).not.toHaveBeenCalled();
    expect(addEventListenerMock).toHaveBeenCalledTimes(1);
    expect(listeners).toHaveLength(1);

    voices.push({ lang: 'en-US', name: 'Async English' } as SpeechSynthesisVoice);
    listeners[0]?.();

    await expect(Promise.all([firstSpeech, secondSpeech])).resolves.toEqual([undefined, undefined]);
    expect(speakMock).toHaveBeenCalledTimes(2);
  });

  it('resolves an existing voice wait when a later call observes loaded voices', async () => {
    const voices: SpeechSynthesisVoice[] = [];
    const speakMock = vi.fn((utterance: MockSpeechSynthesisUtterance) => {
      utterance.onend?.();
    });

    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => voices,
        speak: speakMock,
        cancel: vi.fn(),
        addEventListener: vi.fn(),
      },
      writable: true,
      configurable: true,
    });

    const { speak } = await loadSpeechModule();
    const firstSpeech = speak('first', 'en-US');

    voices.push({ lang: 'en-US', name: 'Late English' } as SpeechSynthesisVoice);
    await expect(speak('second', 'en-US')).resolves.toBeUndefined();

    await expect(Promise.race([
      firstSpeech.then(() => 'resolved'),
      new Promise<string>((resolve) => setTimeout(() => resolve('pending'), 0)),
    ])).resolves.toBe('resolved');
    expect(speakMock).toHaveBeenCalledTimes(2);
  });
});
