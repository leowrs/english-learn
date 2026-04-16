/**
 * Programmatic BGM — Web Audio API synthesized background music loops.
 * Generates ambient music procedurally, no audio files needed.
 */

let bgmCtx: AudioContext | null = null;
let currentNodes: AudioNode[] = [];
let currentGainNode: GainNode | null = null;
let isPlaying = false;
let animationFrameId: number | null = null;

function getContext(): AudioContext {
  if (!bgmCtx) {
    bgmCtx = new AudioContext();
  }
  return bgmCtx;
}

function stopAllNodes(): void {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  for (const node of currentNodes) {
    try {
      if (node instanceof OscillatorNode) {
        node.stop();
      } else if (node instanceof AudioBufferSourceNode) {
        node.stop();
      }
      node.disconnect();
    } catch {
      // Node may already be stopped
    }
  }
  currentNodes = [];

  if (currentGainNode) {
    currentGainNode.disconnect();
    currentGainNode = null;
  }

  isPlaying = false;
}

/** Create a master gain node for volume control */
function createMasterGain(volume: number): GainNode {
  const ctx = getContext();
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume * 0.15, ctx.currentTime);
  gain.connect(ctx.destination);
  currentGainNode = gain;
  return gain;
}

/**
 * Main menu BGM: gentle ambient pad with subtle shimmer.
 * Low-frequency warmth + high ethereal tones.
 */
function playMainMenuBgm(volume: number): void {
  const ctx = getContext();
  const master = createMasterGain(volume);

  // Warm pad: layered detuned oscillators
  const padFreqs = [130.81, 196.00, 261.63]; // C3, G3, C4
  for (const freq of padFreqs) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    currentNodes.push(osc, gain);
  }

  // Gentle LFO for movement
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.2, ctx.currentTime);
  lfoGain.gain.setValueAtTime(3, ctx.currentTime);
  lfo.connect(lfoGain);

  const modOsc = ctx.createOscillator();
  const modGain = ctx.createGain();
  modOsc.type = 'sine';
  modOsc.frequency.setValueAtTime(392.00, ctx.currentTime); // G4
  lfoGain.connect(modOsc.frequency);
  modGain.gain.setValueAtTime(0.04, ctx.currentTime);
  modOsc.connect(modGain);
  modGain.connect(master);
  modOsc.start();
  lfo.start();
  currentNodes.push(lfo, lfoGain, modOsc, modGain);

  isPlaying = true;
}

/**
 * Story BGM: warm strings-like pad with slow evolution.
 */
function playStoryBgm(volume: number): void {
  const ctx = getContext();
  const master = createMasterGain(volume);

  // String-like pad: sawtooth with heavy filtering
  const freqs = [146.83, 220.00, 293.66, 349.23]; // D3, A3, D4, F4
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(400, ctx.currentTime);
  filter.Q.setValueAtTime(1, ctx.currentTime);
  filter.connect(master);

  for (const freq of freqs) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.03, ctx.currentTime);
    osc.connect(gain);
    gain.connect(filter);
    osc.start();
    currentNodes.push(osc, gain);
  }
  currentNodes.push(filter);

  // Slow filter sweep for movement
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.08, ctx.currentTime);
  lfoGain.gain.setValueAtTime(200, ctx.currentTime);
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
  currentNodes.push(lfo, lfoGain);

  isPlaying = true;
}

/**
 * Challenge BGM: rhythmic pulse with energy.
 */
function playChallengeBgm(volume: number): void {
  const ctx = getContext();
  const master = createMasterGain(volume);

  // Base pulse
  const baseFreqs = [164.81, 196.00]; // E3, G3
  for (const freq of baseFreqs) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.025, ctx.currentTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, ctx.currentTime);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start();
    currentNodes.push(osc, gain, filter);
  }

  // Rhythmic amplitude modulation
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'square';
  lfo.frequency.setValueAtTime(2, ctx.currentTime); // 2 Hz pulse
  lfoGain.gain.setValueAtTime(0.015, ctx.currentTime);
  lfo.connect(lfoGain);
  lfoGain.connect(master.gain);
  lfo.start();
  currentNodes.push(lfo, lfoGain);

  // High shimmer
  const shimmer = ctx.createOscillator();
  const shimmerGain = ctx.createGain();
  shimmer.type = 'sine';
  shimmer.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
  shimmerGain.gain.setValueAtTime(0.02, ctx.currentTime);
  shimmer.connect(shimmerGain);
  shimmerGain.connect(master);
  shimmer.start();
  currentNodes.push(shimmer, shimmerGain);

  isPlaying = true;
}

/**
 * Review BGM: meditative ambient with slow breathing feel.
 */
function playReviewBgm(volume: number): void {
  const ctx = getContext();
  const master = createMasterGain(volume);

  // Deep drone
  const drone = ctx.createOscillator();
  const droneGain = ctx.createGain();
  drone.type = 'sine';
  drone.frequency.setValueAtTime(110.00, ctx.currentTime); // A2
  droneGain.gain.setValueAtTime(0.06, ctx.currentTime);
  drone.connect(droneGain);
  droneGain.connect(master);
  drone.start();
  currentNodes.push(drone, droneGain);

  // Gentle fifth
  const fifth = ctx.createOscillator();
  const fifthGain = ctx.createGain();
  fifth.type = 'sine';
  fifth.frequency.setValueAtTime(164.81, ctx.currentTime); // E3
  fifthGain.gain.setValueAtTime(0.04, ctx.currentTime);
  fifth.connect(fifthGain);
  fifthGain.connect(master);
  fifth.start();
  currentNodes.push(fifth, fifthGain);

  // Breathing LFO on volume
  const breathLfo = ctx.createOscillator();
  const breathGain = ctx.createGain();
  breathLfo.type = 'sine';
  breathLfo.frequency.setValueAtTime(0.15, ctx.currentTime); // ~4 sec cycle
  breathGain.gain.setValueAtTime(0.03, ctx.currentTime);
  breathLfo.connect(breathGain);
  breathGain.connect(master.gain);
  breathLfo.start();
  currentNodes.push(breathLfo, breathGain);

  isPlaying = true;
}

export type BgmTrack = 'main-menu' | 'story' | 'challenge' | 'review';

const TRACK_PLAYERS: Record<BgmTrack, (volume: number) => void> = {
  'main-menu': playMainMenuBgm,
  'story': playStoryBgm,
  'challenge': playChallengeBgm,
  'review': playReviewBgm,
};

let pendingStopTimeout: ReturnType<typeof setTimeout> | null = null;

/** Start playing a BGM track. Stops any currently playing track first. */
export function startProgrammaticBgm(track: BgmTrack, volume: number): void {
  // Cancel any pending delayed stop to prevent it from killing the new track
  if (pendingStopTimeout !== null) {
    clearTimeout(pendingStopTimeout);
    pendingStopTimeout = null;
  }
  stopAllNodes();
  const player = TRACK_PLAYERS[track];
  if (player) {
    player(volume);
  }
}

/** Stop the currently playing BGM track with a quick fade. */
export function stopProgrammaticBgm(): void {
  if (!isPlaying) return;

  if (currentGainNode) {
    const ctx = getContext();
    const now = ctx.currentTime;
    currentGainNode.gain.setValueAtTime(currentGainNode.gain.value, now);
    currentGainNode.gain.linearRampToValueAtTime(0, now + 0.5);

    pendingStopTimeout = setTimeout(() => {
      pendingStopTimeout = null;
      stopAllNodes();
    }, 600);
  } else {
    stopAllNodes();
  }
}

/** Update BGM volume in real-time. */
export function updateProgrammaticBgmVolume(volume: number): void {
  if (currentGainNode) {
    const ctx = getContext();
    currentGainNode.gain.setValueAtTime(volume * 0.15, ctx.currentTime);
  }
}

/** Check if BGM is currently playing. */
export function isBgmPlaying(): boolean {
  return isPlaying;
}
