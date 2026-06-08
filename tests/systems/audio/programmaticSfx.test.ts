import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type ProgrammaticSfxModule = typeof import('../../../src/systems/audio/programmaticSfx');

class MockAudioParam {
  public readonly setValueAtTime = vi.fn();
  public readonly exponentialRampToValueAtTime = vi.fn();
}

class MockOscillator {
  public type: OscillatorType = 'sine';
  public readonly frequency = new MockAudioParam();
  public readonly connect = vi.fn();
  public readonly start = vi.fn();
  public readonly stop = vi.fn();
  public onended: (() => void) | null = null;
}

class MockGain {
  public readonly gain = new MockAudioParam();
  public readonly connect = vi.fn();
}

const oscillators: MockOscillator[] = [];
const bufferSources: MockBufferSource[] = [];

class MockBuffer {
  public readonly getChannelData = vi.fn(() => new Float32Array(128));
}

class MockBufferSource {
  public buffer: MockBuffer | null = null;
  public readonly connect = vi.fn();
  public readonly start = vi.fn();
  public readonly stop = vi.fn();
  public onended: (() => void) | null = null;
}

class MockBiquadFilter {
  public type: BiquadFilterType = 'lowpass';
  public readonly frequency = new MockAudioParam();
  public readonly connect = vi.fn();
}

class MockAudioContext {
  public readonly state: AudioContextState = 'running';
  public readonly currentTime = 10;
  public readonly sampleRate = 44_100;
  public readonly destination = {};

  public readonly createOscillator = vi.fn(() => {
    const oscillator = new MockOscillator();
    oscillators.push(oscillator);
    return oscillator;
  });

  public readonly createGain = vi.fn(() => new MockGain());
  public readonly createBuffer = vi.fn(() => new MockBuffer());
  public readonly createBufferSource = vi.fn(() => {
    const source = new MockBufferSource();
    bufferSources.push(source);
    return source;
  });
  public readonly createBiquadFilter = vi.fn(() => new MockBiquadFilter());
  public readonly resume = vi.fn();
}

async function loadProgrammaticSfx(): Promise<ProgrammaticSfxModule> {
  vi.resetModules();
  return import('../../../src/systems/audio/programmaticSfx');
}

function installAudioContext(): void {
  Object.defineProperty(window, 'AudioContext', {
    value: MockAudioContext,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(globalThis, 'AudioContext', {
    value: MockAudioContext,
    writable: true,
    configurable: true,
  });
}

describe('programmaticSfx', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    oscillators.length = 0;
    bufferSources.length = 0;
    installAudioContext();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(window, 'AudioContext');
    Reflect.deleteProperty(globalThis, 'AudioContext');
  });

  it('plays delayed tones when an effect is allowed to complete', async () => {
    const { playCorrect } = await loadProgrammaticSfx();

    playCorrect(1);
    expect(oscillators).toHaveLength(1);

    vi.advanceTimersByTime(100);
    expect(oscillators).toHaveLength(2);

    vi.advanceTimersByTime(100);
    expect(oscillators).toHaveLength(3);
  });

  it('cancels delayed tones when stopped before the sequence completes', async () => {
    const { playCorrect, stopProgrammaticSfx } = await loadProgrammaticSfx();

    playCorrect(1);
    expect(oscillators).toHaveLength(1);

    stopProgrammaticSfx();
    expect(oscillators[0]?.stop).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(250);

    expect(oscillators).toHaveLength(1);
  });

  it('stops page-turn buffer sources when stopped during playback', async () => {
    const { playPageTurn, stopProgrammaticSfx } = await loadProgrammaticSfx();

    playPageTurn(1);
    expect(bufferSources).toHaveLength(1);

    stopProgrammaticSfx();

    expect(bufferSources[0]?.stop).toHaveBeenCalledTimes(1);
  });
});
