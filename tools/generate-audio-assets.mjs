import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { isCliEntrypoint } from './cli-entrypoint.mjs';

export { isCliEntrypoint } from './cli-entrypoint.mjs';

const SAMPLE_RATE = 44100;
const TWO_PI = Math.PI * 2;
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = dirname(SCRIPT_DIR);
const AUDIO_ROOT = join(PROJECT_ROOT, 'public', 'assets', 'audio');
const BGM_DIR = join(AUDIO_ROOT, 'bgm');
const SFX_DIR = join(AUDIO_ROOT, 'sfx');
const AUDIO_METADATA_PATH = join(PROJECT_ROOT, 'src', 'systems', 'audio', 'audioAssetMetadata.json');

function createBuffer(seconds) {
  return new Float32Array(Math.ceil(seconds * SAMPLE_RATE));
}

function noteToFrequency(note) {
  const match = /^([A-G])(#?)(-?\d)$/.exec(note);
  if (!match) throw new Error(`Invalid note: ${note}`);

  const [, letter, sharp, octaveText] = match;
  const semitoneMap = {
    C: -9,
    D: -7,
    E: -5,
    F: -4,
    G: -2,
    A: 0,
    B: 2,
  };
  const octave = Number(octaveText);
  const semitonesFromA4 = semitoneMap[letter] + (sharp ? 1 : 0) + (octave - 4) * 12;
  return 440 * (2 ** (semitonesFromA4 / 12));
}

function oscillator(type, phase) {
  const cycle = (phase / TWO_PI) % 1;
  switch (type) {
    case 'triangle':
      return 1 - 4 * Math.abs(Math.round(cycle - 0.25) - (cycle - 0.25));
    case 'saw':
      return 2 * cycle - 1;
    case 'square':
      return cycle < 0.5 ? 1 : -1;
    default:
      return Math.sin(phase);
  }
}

function adsr(time, duration, attack, decay, sustain, release) {
  if (time < attack) return attack <= 0 ? 1 : time / attack;
  if (time < attack + decay) {
    const progress = (time - attack) / Math.max(decay, 0.001);
    return 1 - (1 - sustain) * progress;
  }
  if (time < duration - release) return sustain;

  const progress = (time - (duration - release)) / Math.max(release, 0.001);
  return Math.max(0, sustain * (1 - progress));
}

function addTone(buffer, options) {
  const {
    start,
    duration,
    frequency,
    gain = 0.2,
    type = 'sine',
    attack = 0.01,
    decay = 0.08,
    sustain = 0.75,
    release = 0.12,
    vibratoDepth = 0,
    vibratoRate = 4,
  } = options;

  const startIndex = Math.max(0, Math.floor(start * SAMPLE_RATE));
  const endIndex = Math.min(buffer.length, Math.floor((start + duration) * SAMPLE_RATE));
  let phase = 0;

  for (let i = startIndex; i < endIndex; i += 1) {
    const t = (i - startIndex) / SAMPLE_RATE;
    const baseFrequency = typeof frequency === 'function' ? frequency(t) : frequency;
    const vibrato = vibratoDepth === 0 ? 0 : Math.sin(TWO_PI * vibratoRate * t) * vibratoDepth;
    const currentFrequency = baseFrequency * (1 + vibrato);
    phase += TWO_PI * currentFrequency / SAMPLE_RATE;
    buffer[i] += oscillator(type, phase) * gain * adsr(t, duration, attack, decay, sustain, release);
  }
}

function addNoise(buffer, options) {
  const {
    start,
    duration,
    gain = 0.2,
    attack = 0.005,
    release = 0.08,
    tone = 0.5,
  } = options;

  const startIndex = Math.max(0, Math.floor(start * SAMPLE_RATE));
  const endIndex = Math.min(buffer.length, Math.floor((start + duration) * SAMPLE_RATE));
  let previous = 0;
  let seed = 0xdecafbad;

  for (let i = startIndex; i < endIndex; i += 1) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const raw = ((seed >>> 0) / 0xffffffff) * 2 - 1;
    const filtered = previous * tone + raw * (1 - tone);
    previous = filtered;
    const t = (i - startIndex) / SAMPLE_RATE;
    buffer[i] += filtered * gain * adsr(t, duration, attack, 0.03, 0.6, release);
  }
}

function addChord(buffer, start, duration, notes, options = {}) {
  const freqs = notes.map(noteToFrequency);
  const gain = options.gain ?? 0.08;
  for (const freq of freqs) {
    addTone(buffer, {
      start,
      duration,
      frequency: (t) => freq * (1 + Math.sin(TWO_PI * 0.11 * (start + t)) * 0.0018),
      type: options.type ?? 'sine',
      gain,
      attack: options.attack ?? 0.8,
      decay: options.decay ?? 0.4,
      sustain: options.sustain ?? 0.82,
      release: options.release ?? 1.2,
      vibratoDepth: options.vibratoDepth ?? 0.001,
      vibratoRate: options.vibratoRate ?? 0.23,
    });
  }
}

function addArpeggio(buffer, start, duration, notes, options = {}) {
  const step = options.step ?? 0.5;
  const gain = options.gain ?? 0.08;
  const noteDuration = options.noteDuration ?? step * 0.9;
  let cursor = start;
  let index = 0;

  while (cursor < start + duration) {
    addTone(buffer, {
      start: cursor,
      duration: Math.min(noteDuration, start + duration - cursor),
      frequency: noteToFrequency(notes[index % notes.length]),
      type: options.type ?? 'triangle',
      gain,
      attack: options.attack ?? 0.01,
      decay: options.decay ?? 0.08,
      sustain: options.sustain ?? 0.35,
      release: options.release ?? 0.18,
      vibratoDepth: options.vibratoDepth ?? 0,
    });
    cursor += step;
    index += 1;
  }
}

function addPulse(buffer, start, duration, every, note, options = {}) {
  let cursor = start;
  while (cursor < start + duration) {
    addTone(buffer, {
      start: cursor,
      duration: options.duration ?? 0.12,
      frequency: noteToFrequency(note),
      type: options.type ?? 'sine',
      gain: options.gain ?? 0.16,
      attack: options.attack ?? 0.002,
      decay: options.decay ?? 0.03,
      sustain: options.sustain ?? 0.2,
      release: options.release ?? 0.08,
    });
    cursor += every;
  }
}

function fadeEdges(buffer, seconds) {
  const count = Math.min(buffer.length / 2, Math.floor(seconds * SAMPLE_RATE));
  for (let i = 0; i < count; i += 1) {
    const factor = i / count;
    buffer[i] *= factor;
    buffer[buffer.length - 1 - i] *= factor;
  }
}

function normalize(buffer, targetPeak = 0.92) {
  let peak = 0;
  for (const sample of buffer) {
    peak = Math.max(peak, Math.abs(sample));
  }
  if (peak <= targetPeak || peak === 0) return;

  const scale = targetPeak / peak;
  for (let i = 0; i < buffer.length; i += 1) {
    buffer[i] *= scale;
  }
}

function writeWav(filePath, buffer) {
  const bytesPerSample = 2;
  const dataSize = buffer.length * bytesPerSample;
  const wav = Buffer.alloc(44 + dataSize);

  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SAMPLE_RATE, 24);
  wav.writeUInt32LE(SAMPLE_RATE * bytesPerSample, 28);
  wav.writeUInt16LE(bytesPerSample, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < buffer.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, buffer[i]));
    wav.writeInt16LE(Math.round(sample * 32767), 44 + i * bytesPerSample);
  }

  writeFileSync(filePath, wav);
}

function convertToMp3(wavPath, mp3Path, bitrate = '128k') {
  const result = spawnSync('ffmpeg', [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    wavPath,
    '-codec:a',
    'libmp3lame',
    '-b:a',
    bitrate,
    mp3Path,
  ], { stdio: 'inherit' });

  if (result.status !== 0 || !existsSync(mp3Path)) {
    throw new Error(`ffmpeg failed to create ${mp3Path}`);
  }
}

function buildMainMenu() {
  const buffer = createBuffer(32);
  const progression = [
    ['C3', 'G3', 'E4', 'G4'],
    ['A2', 'E3', 'C4', 'E4'],
    ['F2', 'C3', 'A3', 'C4'],
    ['G2', 'D3', 'B3', 'D4'],
  ];
  progression.forEach((chord, index) => addChord(buffer, index * 8, 8.4, chord, {
    gain: 0.055,
    type: 'sine',
    attack: 1.2,
    release: 1.6,
  }));
  addArpeggio(buffer, 0, 32, ['C5', 'E5', 'G5', 'B5', 'G5', 'E5'], {
    step: 1,
    noteDuration: 0.6,
    gain: 0.045,
    type: 'triangle',
    release: 0.3,
  });
  addPulse(buffer, 0.5, 31, 4, 'C3', { gain: 0.07, duration: 0.18, type: 'sine' });
  fadeEdges(buffer, 1.2);
  normalize(buffer);
  return buffer;
}

function buildStory() {
  const buffer = createBuffer(36);
  const progression = [
    ['D3', 'A3', 'F4', 'A4'],
    ['B2', 'F3', 'D4', 'F4'],
    ['G2', 'D3', 'B3', 'D4'],
    ['A2', 'E3', 'C4', 'E4'],
  ];
  progression.forEach((chord, index) => addChord(buffer, index * 9, 9.5, chord, {
    gain: 0.05,
    type: 'saw',
    attack: 1.4,
    decay: 0.8,
    sustain: 0.62,
    release: 1.8,
    vibratoDepth: 0.002,
    vibratoRate: 0.18,
  }));
  addArpeggio(buffer, 2, 32, ['D4', 'F4', 'A4', 'C5', 'A4', 'F4'], {
    step: 1.5,
    noteDuration: 1.1,
    gain: 0.035,
    type: 'sine',
    attack: 0.05,
    release: 0.7,
  });
  addTone(buffer, {
    start: 18,
    duration: 12,
    frequency: (t) => noteToFrequency('D5') * (1 + Math.sin(TWO_PI * 0.08 * t) * 0.002),
    gain: 0.035,
    type: 'sine',
    attack: 2,
    decay: 1,
    sustain: 0.7,
    release: 2,
  });
  fadeEdges(buffer, 1.5);
  normalize(buffer);
  return buffer;
}

function buildChallenge() {
  const buffer = createBuffer(24);
  const progression = [
    ['E2', 'B2', 'G3'],
    ['G2', 'D3', 'B3'],
    ['C3', 'G3', 'E4'],
    ['D3', 'A3', 'F4'],
  ];
  progression.forEach((chord, index) => addChord(buffer, index * 6, 6.2, chord, {
    gain: 0.045,
    type: 'square',
    attack: 0.15,
    decay: 0.2,
    sustain: 0.45,
    release: 0.5,
  }));
  addArpeggio(buffer, 0, 24, ['E4', 'G4', 'B4', 'D5', 'B4', 'G4'], {
    step: 0.25,
    noteDuration: 0.16,
    gain: 0.05,
    type: 'triangle',
    release: 0.07,
  });
  addPulse(buffer, 0, 24, 0.5, 'E2', { gain: 0.14, duration: 0.08, type: 'sine' });
  for (let t = 0.25; t < 24; t += 0.5) {
    addNoise(buffer, { start: t, duration: 0.055, gain: 0.04, release: 0.025, tone: 0.08 });
  }
  fadeEdges(buffer, 0.45);
  normalize(buffer);
  return buffer;
}

function buildReview() {
  const buffer = createBuffer(34);
  addChord(buffer, 0, 34, ['A2', 'E3', 'C4', 'E4'], {
    gain: 0.055,
    type: 'sine',
    attack: 2.2,
    decay: 1.2,
    sustain: 0.78,
    release: 2.5,
  });
  addChord(buffer, 8, 18, ['F2', 'C3', 'A3', 'C4'], {
    gain: 0.035,
    type: 'sine',
    attack: 3,
    release: 3,
  });
  addArpeggio(buffer, 1, 32, ['A4', 'C5', 'E5', 'G5', 'E5', 'C5'], {
    step: 2,
    noteDuration: 1.3,
    gain: 0.032,
    type: 'triangle',
    attack: 0.08,
    release: 0.9,
  });
  addNoise(buffer, { start: 0, duration: 34, gain: 0.012, attack: 2, release: 2, tone: 0.96 });
  fadeEdges(buffer, 1.8);
  normalize(buffer);
  return buffer;
}

function buildPageTurn() {
  const buffer = createBuffer(0.23);
  addNoise(buffer, { start: 0.01, duration: 0.17, gain: 0.28, attack: 0.003, release: 0.11, tone: 0.18 });
  addTone(buffer, { start: 0.02, duration: 0.12, frequency: (t) => 780 - t * 2100, gain: 0.08, type: 'sine', release: 0.08 });
  fadeEdges(buffer, 0.01);
  normalize(buffer);
  return buffer;
}

function buildChoiceSelect() {
  const buffer = createBuffer(0.16);
  addTone(buffer, { start: 0.005, duration: 0.09, frequency: (t) => 520 + t * 1300, gain: 0.3, type: 'triangle', release: 0.04 });
  addTone(buffer, { start: 0.075, duration: 0.06, frequency: 1046.5, gain: 0.12, type: 'sine', release: 0.03 });
  fadeEdges(buffer, 0.005);
  normalize(buffer);
  return buffer;
}

function buildCorrect() {
  const buffer = createBuffer(0.42);
  addTone(buffer, { start: 0, duration: 0.16, frequency: noteToFrequency('C5'), gain: 0.24, type: 'sine', release: 0.08 });
  addTone(buffer, { start: 0.11, duration: 0.17, frequency: noteToFrequency('E5'), gain: 0.22, type: 'sine', release: 0.08 });
  addTone(buffer, { start: 0.23, duration: 0.18, frequency: noteToFrequency('G5'), gain: 0.2, type: 'sine', release: 0.1 });
  fadeEdges(buffer, 0.008);
  normalize(buffer);
  return buffer;
}

function buildIncorrect() {
  const buffer = createBuffer(0.36);
  addTone(buffer, { start: 0, duration: 0.26, frequency: (t) => 220 - t * 260, gain: 0.22, type: 'saw', attack: 0.005, release: 0.1 });
  addTone(buffer, { start: 0.04, duration: 0.24, frequency: (t) => 185 - t * 170, gain: 0.13, type: 'square', attack: 0.005, release: 0.1 });
  fadeEdges(buffer, 0.012);
  normalize(buffer);
  return buffer;
}

function buildLevelUp() {
  const buffer = createBuffer(1.1);
  ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((note, index) => {
    addTone(buffer, { start: index * 0.13, duration: 0.34, frequency: noteToFrequency(note), gain: 0.18, type: 'triangle', release: 0.18 });
  });
  addNoise(buffer, { start: 0.42, duration: 0.55, gain: 0.05, attack: 0.02, release: 0.35, tone: 0.35 });
  fadeEdges(buffer, 0.02);
  normalize(buffer);
  return buffer;
}

function buildButtonClick() {
  const buffer = createBuffer(0.09);
  addTone(buffer, { start: 0, duration: 0.045, frequency: 920, gain: 0.28, type: 'square', attack: 0.001, decay: 0.01, sustain: 0.1, release: 0.025 });
  addNoise(buffer, { start: 0.005, duration: 0.035, gain: 0.08, attack: 0.001, release: 0.02, tone: 0.12 });
  fadeEdges(buffer, 0.004);
  normalize(buffer);
  return buffer;
}

function buildChallengeStart() {
  const buffer = createBuffer(0.72);
  addNoise(buffer, { start: 0, duration: 0.38, gain: 0.16, attack: 0.02, release: 0.22, tone: 0.72 });
  addTone(buffer, { start: 0.12, duration: 0.42, frequency: (t) => 260 + t * 1000, gain: 0.18, type: 'sine', attack: 0.02, release: 0.14 });
  addTone(buffer, { start: 0.48, duration: 0.16, frequency: noteToFrequency('E5'), gain: 0.19, type: 'triangle', release: 0.08 });
  fadeEdges(buffer, 0.012);
  normalize(buffer);
  return buffer;
}

function buildChallengeComplete() {
  const buffer = createBuffer(1.2);
  ['G4', 'C5', 'E5', 'G5'].forEach((note, index) => {
    addTone(buffer, { start: index * 0.12, duration: 0.42, frequency: noteToFrequency(note), gain: 0.2, type: 'triangle', release: 0.18 });
  });
  addChord(buffer, 0.52, 0.6, ['C4', 'E4', 'G4', 'C5'], { gain: 0.08, type: 'sine', attack: 0.04, release: 0.25 });
  addNoise(buffer, { start: 0.58, duration: 0.45, gain: 0.045, attack: 0.02, release: 0.28, tone: 0.4 });
  fadeEdges(buffer, 0.018);
  normalize(buffer);
  return buffer;
}

function buildCardReveal() {
  const buffer = createBuffer(0.28);
  addTone(buffer, { start: 0, duration: 0.12, frequency: (t) => 520 + t * 1300, gain: 0.16, type: 'triangle', release: 0.07 });
  addNoise(buffer, { start: 0.03, duration: 0.16, gain: 0.07, attack: 0.003, release: 0.09, tone: 0.35 });
  addTone(buffer, { start: 0.13, duration: 0.12, frequency: noteToFrequency('C6'), gain: 0.11, type: 'sine', release: 0.08 });
  fadeEdges(buffer, 0.008);
  normalize(buffer);
  return buffer;
}

function buildAchievementUnlock() {
  const buffer = createBuffer(1.35);
  ['C5', 'E5', 'G5', 'B5', 'C6'].forEach((note, index) => {
    addTone(buffer, { start: index * 0.11, duration: 0.42, frequency: noteToFrequency(note), gain: 0.16, type: 'triangle', release: 0.2 });
  });
  addChord(buffer, 0.58, 0.62, ['C4', 'E4', 'G4', 'C5'], { gain: 0.065, type: 'sine', attack: 0.04, release: 0.28 });
  addNoise(buffer, { start: 0.58, duration: 0.52, gain: 0.045, attack: 0.02, release: 0.32, tone: 0.42 });
  fadeEdges(buffer, 0.018);
  normalize(buffer);
  return buffer;
}

function buildSaveSlot() {
  const buffer = createBuffer(0.48);
  addTone(buffer, { start: 0, duration: 0.18, frequency: noteToFrequency('A4'), gain: 0.16, type: 'triangle', release: 0.08 });
  addTone(buffer, { start: 0.13, duration: 0.2, frequency: noteToFrequency('D5'), gain: 0.14, type: 'sine', release: 0.1 });
  addNoise(buffer, { start: 0.03, duration: 0.16, gain: 0.045, attack: 0.004, release: 0.09, tone: 0.6 });
  fadeEdges(buffer, 0.012);
  normalize(buffer);
  return buffer;
}

function buildQuestReward() {
  const buffer = createBuffer(0.82);
  addTone(buffer, { start: 0, duration: 0.22, frequency: noteToFrequency('G4'), gain: 0.16, type: 'triangle', release: 0.09 });
  addTone(buffer, { start: 0.14, duration: 0.24, frequency: noteToFrequency('B4'), gain: 0.15, type: 'triangle', release: 0.1 });
  addTone(buffer, { start: 0.3, duration: 0.3, frequency: noteToFrequency('E5'), gain: 0.15, type: 'sine', release: 0.16 });
  addNoise(buffer, { start: 0.32, duration: 0.3, gain: 0.035, attack: 0.01, release: 0.2, tone: 0.45 });
  fadeEdges(buffer, 0.014);
  normalize(buffer);
  return buffer;
}

const bgmBuilders = {
  'main-menu': buildMainMenu,
  story: buildStory,
  challenge: buildChallenge,
  review: buildReview,
};

const sfxBuilders = {
  'page-turn': buildPageTurn,
  'choice-select': buildChoiceSelect,
  correct: buildCorrect,
  incorrect: buildIncorrect,
  'level-up': buildLevelUp,
  'button-click': buildButtonClick,
  'challenge-start': buildChallengeStart,
  'challenge-complete': buildChallengeComplete,
  'card-reveal': buildCardReveal,
  'achievement-unlock': buildAchievementUnlock,
  'save-slot': buildSaveSlot,
  'quest-reward': buildQuestReward,
};

export function buildAudioAssetManifest(metadata, options = {}) {
  const includeBgm = options.includeBgm ?? false;

  return {
    source: metadata.source,
    note: metadata.note,
    bgm: metadata.bgm.map(({ id, title, file, prompt, source }) => ({
      id,
      title,
      file,
      prompt,
      source: includeBgm ? 'local-procedural-generator' : source,
    })),
    sfx: metadata.sfx.map(({ id, file, prompt, source }) => ({
      id,
      file,
      prompt,
      source,
    })),
  };
}

export function writeAudioAssetManifest(audioRoot, metadata, options = {}) {
  const manifest = buildAudioAssetManifest(metadata, options);
  writeFileSync(join(audioRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

export function runAudioAssetGeneration({
  includeBgm = false,
  audioRoot = AUDIO_ROOT,
  bgmDir = join(audioRoot, 'bgm'),
  sfxDir = join(audioRoot, 'sfx'),
  metadataPath = AUDIO_METADATA_PATH,
  log = console.log,
} = {}) {
  const audioMetadata = JSON.parse(readFileSync(metadataPath, 'utf-8'));

  mkdirSync(bgmDir, { recursive: true });
  mkdirSync(sfxDir, { recursive: true });

  if (includeBgm) {
    for (const track of audioMetadata.bgm) {
      const build = bgmBuilders[track.id];
      if (!build) throw new Error(`Missing BGM builder for ${track.id}`);

      const wavPath = join(bgmDir, `${track.id}.wav`);
      const mp3Path = join(bgmDir, `${track.id}.mp3`);
      writeWav(wavPath, build());
      convertToMp3(wavPath, mp3Path);
      rmSync(wavPath);
    }
  }

  for (const track of audioMetadata.sfx) {
    const build = sfxBuilders[track.id];
    if (!build) throw new Error(`Missing SFX builder for ${track.id}`);

    writeWav(join(sfxDir, `${track.id}.wav`), build());
  }

  writeAudioAssetManifest(audioRoot, audioMetadata, { includeBgm });
  log(`Generated ${includeBgm ? audioMetadata.bgm.length : 0} BGM tracks and ${audioMetadata.sfx.length} SFX assets in ${audioRoot}`);
}

if (isCliEntrypoint(import.meta.url, process.argv[1])) {
  runAudioAssetGeneration({ includeBgm: process.argv.includes('--include-bgm') });
}
