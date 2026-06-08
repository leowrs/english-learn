/**
 * Programmatic SFX — Web Audio API synthesized sounds.
 * No external audio files needed.
 */

let audioCtx: AudioContext | null = null;
const pendingToneTimeouts = new Set<ReturnType<typeof setTimeout>>();
const activeSources = new Set<AudioScheduledSourceNode>();

function getContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  return audioCtx;
}

/** Resume audio context after user interaction (browser policy). */
export function resumeAudioContext(): void {
  const ctx = getContext();
  if (ctx.state === 'suspended') {
    ctx.resume();
  }
}

function trackSource(source: AudioScheduledSourceNode): void {
  activeSources.add(source);
  const previousOnEnded = source.onended;
  source.onended = function handleEnded(event) {
    activeSources.delete(source);
    previousOnEnded?.call(this, event);
  };
}

function scheduleTone(
  delayMs: number,
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
): void {
  const timeout = setTimeout(() => {
    pendingToneTimeouts.delete(timeout);
    playTone(frequency, duration, type, volume);
  }, delayMs);
  pendingToneTimeouts.add(timeout);
}

export function stopProgrammaticSfx(): void {
  for (const timeout of pendingToneTimeouts) {
    clearTimeout(timeout);
  }
  pendingToneTimeouts.clear();

  for (const source of activeSources) {
    try {
      source.stop();
    } catch {
      // A source can already be stopped by its scheduled end time.
    }
  }
  activeSources.clear();
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  rampDown = true,
): void {
  const ctx = getContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);

  if (rampDown) {
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  }

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
  trackSource(osc);
}

/** Page turn — soft swoosh */
export function playPageTurn(volume: number): void {
  const ctx = getContext();
  const bufferSize = ctx.sampleRate * 0.15;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }

  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  source.buffer = buffer;
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(2000, ctx.currentTime);
  gain.gain.setValueAtTime(volume * 0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
  trackSource(source);
}

/** Choice select — bright click */
export function playChoiceSelect(volume: number): void {
  playTone(800, 0.08, 'sine', volume * 0.3);
  scheduleTone(40, 1200, 0.06, 'sine', volume * 0.2);
}

/** Correct answer — ascending chime */
export function playCorrect(volume: number): void {
  playTone(523, 0.15, 'sine', volume * 0.25);
  scheduleTone(100, 659, 0.15, 'sine', volume * 0.25);
  scheduleTone(200, 784, 0.2, 'sine', volume * 0.3);
}

/** Incorrect answer — descending buzz */
export function playIncorrect(volume: number): void {
  playTone(300, 0.2, 'square', volume * 0.15);
  scheduleTone(150, 250, 0.25, 'square', volume * 0.12);
}

/** Level up — triumphant fanfare */
export function playLevelUp(volume: number): void {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    scheduleTone(i * 120, freq, 0.25, 'sine', volume * 0.3);
  });
}

/** Button click — subtle tap */
export function playButtonClick(volume: number): void {
  playTone(600, 0.05, 'sine', volume * 0.2);
}

/** Challenge start — dramatic build */
export function playChallengeStart(volume: number): void {
  playTone(262, 0.3, 'sine', volume * 0.2);
  scheduleTone(200, 330, 0.3, 'sine', volume * 0.25);
  scheduleTone(400, 392, 0.4, 'sine', volume * 0.3);
}

/** Challenge complete — celebration */
export function playChallengeComplete(volume: number): void {
  const notes = [523, 659, 784, 659, 784, 1047];
  notes.forEach((freq, i) => {
    scheduleTone(i * 100, freq, 0.2, 'sine', volume * 0.25);
  });
}

/** Card reveal — small paper-and-magic shimmer */
export function playCardReveal(volume: number): void {
  playTone(740, 0.07, 'triangle', volume * 0.18);
  scheduleTone(45, 988, 0.08, 'triangle', volume * 0.16);
  scheduleTone(90, 1319, 0.1, 'sine', volume * 0.12);
}

/** Achievement unlock — bright sparkle flourish */
export function playAchievementUnlock(volume: number): void {
  const notes = [659, 831, 988, 1319];
  notes.forEach((freq, i) => {
    scheduleTone(i * 80, freq, 0.16, 'sine', volume * 0.22);
  });
}

/** Save slot — compact confirmation chime */
export function playSaveSlot(volume: number): void {
  playTone(392, 0.08, 'sine', volume * 0.16);
  scheduleTone(70, 784, 0.12, 'sine', volume * 0.18);
}

/** Quest reward — short daily reward sparkle */
export function playQuestReward(volume: number): void {
  playTone(523, 0.08, 'triangle', volume * 0.16);
  scheduleTone(55, 659, 0.08, 'triangle', volume * 0.16);
  scheduleTone(115, 880, 0.14, 'sine', volume * 0.2);
}
