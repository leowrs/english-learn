import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isCliEntrypoint } from './cli-entrypoint.mjs';

export { isCliEntrypoint } from './cli-entrypoint.mjs';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = dirname(SCRIPT_DIR);
const ART_ROOT = join(PROJECT_ROOT, 'public', 'art');
const UI_DIR = join(ART_ROOT, 'ui');
const CHIBI_DIR = join(ART_ROOT, 'chibi');
const PORTRAIT_DIR = join(ART_ROOT, 'portraits');

function writeSvg(filePath, svg) {
  writeFileSync(filePath, `${svg.trim().replace(/[ \t]+$/gm, '')}\n`, 'utf-8');
}

function writeJson(filePath, value) {
  writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf-8');
}

const characters = {
  shenhe: {
    name: 'Shen He',
    skin: '#f0c7ad',
    hair: '#3f4148',
    hair2: '#737985',
    robe: '#345169',
    accent: '#d9a93f',
    eye: '#32465c',
  },
  luyan: {
    name: 'Lu Yan',
    skin: '#efb896',
    hair: '#7b332a',
    hair2: '#b05a34',
    robe: '#2f7056',
    accent: '#e3a53a',
    eye: '#285043',
  },
  suwan: {
    name: 'Su Wan',
    skin: '#f1c2b4',
    hair: '#22263d',
    hair2: '#405187',
    robe: '#294970',
    accent: '#91c8dc',
    eye: '#273b6f',
  },
  jibai: {
    name: 'Ji Bai',
    skin: '#e8bca0',
    hair: '#d9e3f2',
    hair2: '#8fa4c8',
    robe: '#4c4269',
    accent: '#c14951',
    eye: '#3d3658',
  },
  peizheng: {
    name: 'Pei Zheng',
    skin: '#d9a88f',
    hair: '#1d1f27',
    hair2: '#505666',
    robe: '#563444',
    accent: '#a75a49',
    eye: '#2d252b',
  },
};

const expressionStyles = {
  default: { mouth: 'M86 164 Q100 172 114 164', brows: 'neutral', eye: 'open' },
  smile: { mouth: 'M82 160 Q100 181 118 160', brows: 'soft', eye: 'open' },
  happy: { mouth: 'M80 158 Q100 185 120 158', brows: 'soft', eye: 'happy' },
  worried: { mouth: 'M86 172 Q100 160 114 172', brows: 'worried', eye: 'open' },
  thinking: { mouth: 'M88 166 Q101 170 112 164', brows: 'focused', eye: 'side' },
  thoughtful: { mouth: 'M88 166 Q101 170 112 164', brows: 'focused', eye: 'side' },
  surprised: { mouth: 'M100 164 m-8 0 a8 9 0 1 0 16 0 a8 9 0 1 0 -16 0', brows: 'raised', eye: 'wide' },
  grin: { mouth: 'M78 158 Q100 186 122 158 L118 169 Q100 179 82 169 Z', brows: 'soft', eye: 'happy' },
  confident: { mouth: 'M84 160 Q100 176 118 161', brows: 'sharp', eye: 'open' },
  serious: { mouth: 'M86 166 L114 166', brows: 'sharp', eye: 'open' },
  determined: { mouth: 'M84 165 Q100 171 116 165', brows: 'sharp', eye: 'open' },
  stern: { mouth: 'M86 166 L114 166', brows: 'sharp', eye: 'open' },
  cold: { mouth: 'M86 166 L114 166', brows: 'flat', eye: 'narrow' },
  interested: { mouth: 'M86 164 Q100 172 114 164', brows: 'raised', eye: 'side' },
  smirk: { mouth: 'M84 164 Q100 176 118 160', brows: 'sharp', eye: 'side' },
  sad: { mouth: 'M84 172 Q100 160 116 172', brows: 'worried', eye: 'open' },
  angry: { mouth: 'M84 168 Q100 162 116 168', brows: 'angry', eye: 'narrow' },
  enigmatic: { mouth: 'M86 164 Q100 174 114 164', brows: 'flat', eye: 'side' },
  neutral: { mouth: 'M86 164 Q100 172 114 164', brows: 'neutral', eye: 'open' },
};

function browSvg(kind) {
  switch (kind) {
    case 'soft':
      return '<path d="M65 130 Q78 124 91 130" /><path d="M109 130 Q122 124 135 130" />';
    case 'sharp':
      return '<path d="M63 127 L91 133" /><path d="M109 133 L137 127" />';
    case 'angry':
      return '<path d="M62 132 L92 124" /><path d="M108 124 L138 132" />';
    case 'worried':
      return '<path d="M64 127 Q78 135 91 132" /><path d="M109 132 Q122 135 136 127" />';
    case 'focused':
      return '<path d="M63 129 Q78 126 91 130" /><path d="M109 132 Q123 126 137 128" />';
    case 'raised':
      return '<path d="M64 122 Q78 116 92 123" /><path d="M108 123 Q122 116 136 122" />';
    case 'flat':
      return '<path d="M64 129 L92 129" /><path d="M108 129 L136 129" />';
    default:
      return '<path d="M64 128 Q78 124 92 128" /><path d="M108 128 Q122 124 136 128" />';
  }
}

function eyeSvg(kind, color) {
  if (kind === 'happy') {
    return '<path d="M70 143 Q80 135 90 143" /><path d="M110 143 Q120 135 130 143" />';
  }
  if (kind === 'wide') {
    return `<ellipse cx="80" cy="143" rx="9" ry="10" fill="#fff"/><circle cx="80" cy="145" r="4" fill="${color}"/><ellipse cx="120" cy="143" rx="9" ry="10" fill="#fff"/><circle cx="120" cy="145" r="4" fill="${color}"/>`;
  }
  if (kind === 'narrow') {
    return `<ellipse cx="80" cy="143" rx="10" ry="4" fill="#fff"/><circle cx="82" cy="143" r="3" fill="${color}"/><ellipse cx="120" cy="143" rx="10" ry="4" fill="#fff"/><circle cx="118" cy="143" r="3" fill="${color}"/>`;
  }
  if (kind === 'side') {
    return `<ellipse cx="80" cy="143" rx="8" ry="6" fill="#fff"/><circle cx="83" cy="143" r="3.5" fill="${color}"/><ellipse cx="120" cy="143" rx="8" ry="6" fill="#fff"/><circle cx="123" cy="143" r="3.5" fill="${color}"/>`;
  }
  return `<ellipse cx="80" cy="143" rx="8" ry="6" fill="#fff"/><circle cx="80" cy="143" r="3.5" fill="${color}"/><ellipse cx="120" cy="143" rx="8" ry="6" fill="#fff"/><circle cx="120" cy="143" r="3.5" fill="${color}"/>`;
}

function portraitSvg(characterId, expression) {
  const c = characters[characterId];
  const style = expressionStyles[expression] ?? expressionStyles.default;
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 400" role="img" aria-label="${c.name} ${expression} portrait">
  <defs>
    <linearGradient id="robe" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="${c.robe}"/>
      <stop offset="1" stop-color="#161b2d"/>
    </linearGradient>
    <linearGradient id="hair" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="${c.hair2}"/>
      <stop offset="0.55" stop-color="${c.hair}"/>
      <stop offset="1" stop-color="#11131a"/>
    </linearGradient>
  </defs>
  <rect width="200" height="400" fill="none"/>
  <ellipse cx="100" cy="376" rx="64" ry="12" fill="#000" opacity="0.25"/>
  <path d="M46 384 C52 270 58 222 100 222 C142 222 148 270 154 384 Z" fill="url(#robe)"/>
  <path d="M62 252 C48 286 43 325 36 372" fill="none" stroke="${c.accent}" stroke-width="9" stroke-linecap="round" opacity="0.75"/>
  <path d="M138 252 C152 286 157 325 164 372" fill="none" stroke="${c.accent}" stroke-width="9" stroke-linecap="round" opacity="0.75"/>
  <path d="M77 221 L100 273 L123 221" fill="#f5e7bf" opacity="0.95"/>
  <path d="M67 106 C67 55 133 55 133 106 L132 142 C132 184 68 184 68 142 Z" fill="${c.skin}"/>
  <path d="M57 119 C55 72 74 42 104 42 C139 42 154 72 141 125 C136 98 124 86 100 83 C78 86 67 99 57 119 Z" fill="url(#hair)"/>
  <path d="M64 93 C76 112 92 120 111 121 C92 103 81 84 78 63" fill="${c.hair}" opacity="0.85"/>
  <path d="M136 94 C128 114 113 125 94 127 C114 105 125 83 124 62" fill="${c.hair2}" opacity="0.55"/>
  <g fill="none" stroke="#211d25" stroke-width="4" stroke-linecap="round">${browSvg(style.brows)}</g>
  <g stroke="#211d25" stroke-width="3" stroke-linecap="round">${eyeSvg(style.eye, c.eye)}</g>
  <path d="${style.mouth}" fill="${expression === 'surprised' ? '#6f3140' : 'none'}" stroke="#7b3542" stroke-width="4" stroke-linecap="round"/>
  <circle cx="63" cy="160" r="5" fill="#e89295" opacity="0.22"/>
  <circle cx="137" cy="160" r="5" fill="#e89295" opacity="0.22"/>
  <path d="M74 235 Q100 253 126 235" fill="none" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>
</svg>`;
}

function chibiSvg(characterId) {
  const c = characters[characterId];
  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180" role="img" aria-label="${c.name} chibi">
  <defs>
    <radialGradient id="glow" cx="50%" cy="42%" r="55%">
      <stop offset="0" stop-color="${c.accent}" stop-opacity="0.3"/>
      <stop offset="1" stop-color="${c.robe}" stop-opacity="0.08"/>
    </radialGradient>
  </defs>
  <rect width="180" height="180" rx="28" fill="url(#glow)"/>
  <ellipse cx="90" cy="156" rx="44" ry="8" fill="#000" opacity="0.18"/>
  <path d="M50 156 C53 112 62 94 90 94 C118 94 127 112 130 156 Z" fill="${c.robe}"/>
  <circle cx="90" cy="72" r="42" fill="${c.skin}"/>
  <path d="M50 70 C50 31 130 28 135 72 C118 55 83 53 50 70 Z" fill="${c.hair}"/>
  <path d="M56 55 C73 67 91 70 112 67 C94 55 85 42 83 30" fill="${c.hair2}" opacity="0.55"/>
  <ellipse cx="75" cy="77" rx="7" ry="8" fill="#fff"/>
  <ellipse cx="105" cy="77" rx="7" ry="8" fill="#fff"/>
  <circle cx="76" cy="78" r="4" fill="${c.eye}"/>
  <circle cx="104" cy="78" r="4" fill="${c.eye}"/>
  <path d="M77 99 Q90 111 103 99" fill="none" stroke="#7b3542" stroke-width="4" stroke-linecap="round"/>
  <path d="M61 124 L34 111" stroke="${c.accent}" stroke-width="8" stroke-linecap="round"/>
  <path d="M119 124 L146 111" stroke="${c.accent}" stroke-width="8" stroke-linecap="round"/>
  <text x="90" y="168" text-anchor="middle" fill="#f7f1dc" font-family="serif" font-size="13" font-weight="700">${c.name}</text>
</svg>`;
}

function mainMenuHeroSvg() {
  const chibis = Object.entries(characters)
    .map(([id], index) => {
      const c = characters[id];
      const x = 148 + index * 132;
      return `
  <g transform="translate(${x} 360) scale(0.42)">
    <ellipse cx="90" cy="156" rx="44" ry="8" fill="#000" opacity="0.18"/>
    <path d="M50 156 C53 112 62 94 90 94 C118 94 127 112 130 156 Z" fill="${c.robe}"/>
    <circle cx="90" cy="72" r="42" fill="${c.skin}"/>
    <path d="M50 70 C50 31 130 28 135 72 C118 55 83 53 50 70 Z" fill="${c.hair}"/>
    <ellipse cx="75" cy="77" rx="7" ry="8" fill="#fff"/><ellipse cx="105" cy="77" rx="7" ry="8" fill="#fff"/>
    <circle cx="76" cy="78" r="4" fill="${c.eye}"/><circle cx="104" cy="78" r="4" fill="${c.eye}"/>
    <path d="M77 99 Q90 111 103 99" fill="none" stroke="#7b3542" stroke-width="4" stroke-linecap="round"/>
  </g>`;
    })
    .join('');

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" role="img" aria-label="Word Keeper academy main view">
  <defs>
    <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#1d2d49"/>
      <stop offset="0.56" stop-color="#5d6f8c"/>
      <stop offset="1" stop-color="#d7a85f"/>
    </linearGradient>
    <linearGradient id="hall" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#344763"/>
      <stop offset="1" stop-color="#151a2b"/>
    </linearGradient>
  </defs>
  <rect width="960" height="540" fill="url(#sky)"/>
  <circle cx="798" cy="120" r="54" fill="#f7d58a" opacity="0.9"/>
  <g opacity="0.35" fill="#fff4c9">
    <text x="166" y="130" font-family="serif" font-size="42">A</text>
    <text x="742" y="214" font-family="serif" font-size="34">if</text>
    <text x="606" y="92" font-family="serif" font-size="28">word</text>
    <text x="278" y="210" font-family="serif" font-size="30">syntax</text>
  </g>
  <path d="M80 430 L176 188 L480 86 L784 188 L880 430 Z" fill="url(#hall)" opacity="0.96"/>
  <path d="M176 188 L480 108 L784 188" fill="none" stroke="#e2b340" stroke-width="10" opacity="0.85"/>
  <rect x="206" y="238" width="548" height="206" rx="8" fill="#202842"/>
  <path d="M252 430 L300 258 L348 430 M390 430 L438 258 L486 430 M528 430 L576 258 L624 430 M666 430 L714 258 L762 430" fill="none" stroke="#e2b340" stroke-width="8" opacity="0.5"/>
  <rect x="398" y="282" width="164" height="162" rx="78" fill="#101526" stroke="#e2b340" stroke-width="6"/>
  <path d="M462 338 Q480 316 498 338 T534 338" fill="none" stroke="#f2d68d" stroke-width="6" stroke-linecap="round"/>
  <path d="M310 468 Q480 420 650 468" fill="none" stroke="#f7d58a" stroke-width="18" opacity="0.4"/>
  ${chibis}
</svg>`;
}

const portraitVariants = {
  shenhe: ['smile', 'happy', 'worried', 'thinking', 'surprised'],
  luyan: ['grin', 'confident', 'surprised', 'smile'],
  suwan: ['smirk', 'surprised', 'worried', 'sad'],
  jibai: ['cold', 'interested', 'happy', 'sad', 'surprised', 'thoughtful'],
  peizheng: ['happy', 'sad', 'thoughtful', 'worried'],
};

const storyBackgroundAssetKeys = [
  'academy-hall',
  'courtyard',
  'dormitory',
  'final-word-chamber',
  'forbidden-archive',
  'garden',
  'gate-entrance',
  'library',
  'study-hall',
  'subjunctive-gate',
];

const storyPortraitAssetFiles = [
  'jibai-angry.png',
  'jibai-default.png',
  'jibai-determined.png',
  'luyan-angry.png',
  'luyan-default.png',
  'luyan-excited.png',
  'luyan-worried.png',
  'peizheng-default.png',
  'peizheng-enigmatic.png',
  'peizheng-serious.png',
  'shenhe-default.png',
  'shenhe-serious.png',
  'suwan-default.png',
  'suwan-happy.png',
  'suwan-stern.png',
  'suwan-thoughtful.png',
];

export function getVisualAssetCharacterIds() {
  return Object.keys(characters);
}

export function getVisualAssetPortraitVariants() {
  return portraitVariants;
}

export function getStoryBackgroundAssetPaths() {
  return storyBackgroundAssetKeys.map((backgroundKey) => `./backgrounds/${backgroundKey}.png`);
}

export function getStoryPortraitAssetPaths() {
  return storyPortraitAssetFiles.map((fileName) => `./portraits/${fileName}`);
}

export function buildVisualArtManifest({
  characterIds,
  portraitVariants: variants,
  backgroundAssets = getStoryBackgroundAssetPaths(),
  storyPortraitAssets = getStoryPortraitAssetPaths(),
}) {
  return {
    source: 'local-svg-generator',
    note: 'Paths are relative to this manifest file under public/art.',
    ui: [
      './ui/main-menu-hero.svg',
    ],
    chibi: characterIds.map((characterId) => `./chibi/${characterId}.svg`),
    portraits: Object.entries(variants).flatMap(([characterId, expressions]) =>
      expressions.map((expression) => `./portraits/${characterId}-${expression}.svg`),
    ),
    backgrounds: [...backgroundAssets].sort(),
    storyPortraits: [...storyPortraitAssets].sort(),
  };
}

export function runVisualAssetGeneration({
  artRoot = ART_ROOT,
  log = console.log,
} = {}) {
  const uiDir = join(artRoot, 'ui');
  const chibiDir = join(artRoot, 'chibi');
  const portraitDir = join(artRoot, 'portraits');

  mkdirSync(uiDir, { recursive: true });
  mkdirSync(chibiDir, { recursive: true });
  mkdirSync(portraitDir, { recursive: true });

  writeSvg(join(uiDir, 'main-menu-hero.svg'), mainMenuHeroSvg());

  for (const characterId of getVisualAssetCharacterIds()) {
    writeSvg(join(chibiDir, `${characterId}.svg`), chibiSvg(characterId));
  }

  for (const [characterId, expressions] of Object.entries(portraitVariants)) {
    for (const expression of expressions) {
      writeSvg(
        join(portraitDir, `${characterId}-${expression}.svg`),
        portraitSvg(characterId, expression),
      );
    }
  }

  writeJson(
    join(artRoot, 'manifest.json'),
    buildVisualArtManifest({
      characterIds: getVisualAssetCharacterIds(),
      portraitVariants,
    }),
  );

  log('Generated visual expansion assets under public/art');
}

if (isCliEntrypoint(import.meta.url, process.argv[1])) {
  runVisualAssetGeneration();
}
