/**
 * Programmatic SFX — Web Audio API synthesized sounds.
 * No external audio files needed.
 */

let audioCtx: AudioContext | null = null;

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
}

/** Choice select — bright click */
export function playChoiceSelect(volume: number): void {
  playTone(800, 0.08, 'sine', volume * 0.3);
  setTimeout(() => playTone(1200, 0.06, 'sine', volume * 0.2), 40);
}

/** Correct answer — ascending chime */
export function playCorrect(volume: number): void {
  playTone(523, 0.15, 'sine', volume * 0.25);
  setTimeout(() => playTone(659, 0.15, 'sine', volume * 0.25), 100);
  setTimeout(() => playTone(784, 0.2, 'sine', volume * 0.3), 200);
}

/** Incorrect answer — descending buzz */
export function playIncorrect(volume: number): void {
  playTone(300, 0.2, 'square', volume * 0.15);
  setTimeout(() => playTone(250, 0.25, 'square', volume * 0.12), 150);
}

/** Level up — triumphant fanfare */
export function playLevelUp(volume: number): void {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.25, 'sine', volume * 0.3), i * 120);
  });
}

/** Button click — subtle tap */
export function playButtonClick(volume: number): void {
  playTone(600, 0.05, 'sine', volume * 0.2);
}

/** Challenge start — dramatic build */
export function playChallengeStart(volume: number): void {
  playTone(262, 0.3, 'sine', volume * 0.2);
  setTimeout(() => playTone(330, 0.3, 'sine', volume * 0.25), 200);
  setTimeout(() => playTone(392, 0.4, 'sine', volume * 0.3), 400);
}

/** Challenge complete — celebration */
export function playChallengeComplete(volume: number): void {
  const notes = [523, 659, 784, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.2, 'sine', volume * 0.25), i * 100);
  });
}
