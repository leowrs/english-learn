/**
 * Content-wide checks for story art coverage.
 */

import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import { relative, resolve } from 'path';
import { backgroundAssetKeys } from '../../src/assets/backgrounds';
import { portraitCharacterIds } from '../../src/assets/portraits';
import { mainMenuChibiCompanions, mainMenuHeroAsset } from '../../src/screens/mainMenuAssets';

const MAX_BACKGROUND_ASSET_BYTES = 3_000_000;
const MAX_PORTRAIT_ASSET_BYTES = 1_500_000;
const MAX_TOTAL_STORY_ART_BYTES = 42_000_000;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CRC_TABLE = new Uint32Array(256);

for (let index = 0; index < CRC_TABLE.length; index += 1) {
  let value = index;

  for (let bit = 0; bit < 8; bit += 1) {
    value = (value & 1) === 1
      ? 0xedb88320 ^ (value >>> 1)
      : value >>> 1;
  }

  CRC_TABLE[index] = value >>> 0;
}

interface StoryNode {
  readonly characterId?: string;
  readonly expression?: string;
  readonly background?: string;
}

interface StoryChapter {
  readonly nodes: readonly StoryNode[];
}

interface ChapterWrapper {
  readonly chapters: readonly StoryChapter[];
}

interface StoryCharacter {
  readonly id: string;
  readonly portraits: Readonly<Record<string, string>>;
}

interface ArtManifest {
  readonly ui: readonly string[];
  readonly chibi: readonly string[];
  readonly portraits: readonly string[];
  readonly backgrounds: readonly string[];
  readonly storyPortraits: readonly string[];
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf-8')) as T;
}

function storyChapterPaths(): readonly string[] {
  const storyDir = resolve(__dirname, '../../content/story');
  return readdirSync(storyDir)
    .filter((fileName) => /^chapter-\d+\.json$/.test(fileName))
    .sort()
    .map((fileName) => resolve(storyDir, fileName));
}

function storyNodes(): readonly StoryNode[] {
  return storyChapterPaths().flatMap((path) => readJson<ChapterWrapper>(path).chapters)
    .flatMap((chapter) => chapter.nodes);
}

function resolvePublicAsset(assetPath: string): string {
  const normalizedPath = assetPath.startsWith('./') ? assetPath.slice(2) : assetPath;
  return resolve(__dirname, '../../public', normalizedPath);
}

function resolvePublicArtAsset(assetPath: string): string {
  const normalizedPath = assetPath.startsWith('./') ? assetPath.slice(2) : assetPath;
  return resolve(__dirname, '../../public/art', normalizedPath);
}

function listPublicArtAssets(kind: 'backgrounds' | 'portraits'): readonly string[] {
  const artDir = resolve(__dirname, `../../public/art/${kind}`);

  return readdirSync(artDir)
    .filter((fileName) => fileName.endsWith('.png'))
    .sort()
    .map((fileName) => resolve(artDir, fileName));
}

function listPublicSvgAssets(kind: 'chibi' | 'portraits' | 'ui'): readonly string[] {
  const artDir = resolve(__dirname, `../../public/art/${kind}`);

  return readdirSync(artDir)
    .filter((fileName) => fileName.endsWith('.svg'))
    .sort()
    .map((fileName) => resolve(artDir, fileName));
}

function calculatePngCrc(bytes: Buffer): number {
  let crc = 0xffffffff;

  for (const byte of bytes) {
    crc = (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function readPngDimensions(assetPath: string): { readonly width: number; readonly height: number } {
  const fileBytes = readFileSync(assetPath);
  expect(fileBytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE), `${assetPath} should be a PNG`)
    .toBe(true);

  let offset = PNG_SIGNATURE.length;
  let width = 0;
  let height = 0;
  let foundIhdr = false;
  let foundIend = false;

  while (offset < fileBytes.length) {
    expect(offset + 12, `${assetPath} should contain a complete PNG chunk header`)
      .toBeLessThanOrEqual(fileBytes.length);

    const chunkLength = fileBytes.readUInt32BE(offset);
    const chunkTypeStart = offset + 4;
    const chunkDataStart = chunkTypeStart + 4;
    const chunkDataEnd = chunkDataStart + chunkLength;
    const chunkCrcEnd = chunkDataEnd + 4;

    expect(chunkCrcEnd, `${assetPath} should contain a complete PNG chunk`).toBeLessThanOrEqual(
      fileBytes.length,
    );

    const chunkType = fileBytes.subarray(chunkTypeStart, chunkDataStart).toString('ascii');
    const expectedCrc = fileBytes.readUInt32BE(chunkDataEnd);
    const actualCrc = calculatePngCrc(fileBytes.subarray(chunkTypeStart, chunkDataEnd));
    expect(actualCrc, `${assetPath} ${chunkType} chunk CRC should match`).toBe(expectedCrc);

    if (chunkType === 'IHDR') {
      expect(foundIhdr, `${assetPath} should only contain one IHDR chunk`).toBe(false);
      expect(chunkLength, `${assetPath} IHDR chunk should be 13 bytes`).toBe(13);
      width = fileBytes.readUInt32BE(chunkDataStart);
      height = fileBytes.readUInt32BE(chunkDataStart + 4);
      foundIhdr = true;
    }

    offset = chunkCrcEnd;

    if (chunkType === 'IEND') {
      foundIend = true;
      break;
    }
  }

  expect(foundIhdr, `${assetPath} should contain an IHDR chunk`).toBe(true);
  expect(foundIend, `${assetPath} should contain an IEND chunk`).toBe(true);

  return { width, height };
}

describe('Story art coverage', () => {
  const characters = readJson<{ readonly characters: readonly StoryCharacter[] }>(
    resolve(__dirname, '../../content/story/characters.json'),
  ).characters;
  const characterMap = new Map(characters.map((character) => [character.id, character]));
  const nodes = storyNodes();

  it('has generated background assets for every story background key', () => {
    const usedBackgrounds = new Set(nodes.flatMap((node) => (node.background ? [node.background] : [])));

    for (const background of usedBackgrounds) {
      expect(backgroundAssetKeys).toContain(background);
      expect(existsSync(resolvePublicAsset(`./art/backgrounds/${background}.png`))).toBe(true);
    }
  });

  it('has portrait mappings for every rendered story expression', () => {
    const renderedNodes = nodes.filter((node) => node.characterId);

    for (const node of renderedNodes) {
      const characterId = node.characterId!;
      const expression = node.expression ?? 'default';
      const character = characterMap.get(characterId);

      expect(character, `${characterId} should exist in characters.json`).toBeDefined();
      expect(portraitCharacterIds, `${characterId} should have a portrait fallback`).toContain(characterId);

      const portraitPath = character?.portraits[expression];
      expect(portraitPath, `${characterId}.${expression} should map to a portrait`).toBeTruthy();
      expect(portraitPath, `${characterId}.${expression} should use a full-resolution PNG story portrait`)
        .toMatch(/\.png$/);
      expect(existsSync(resolvePublicAsset(portraitPath ?? ''))).toBe(true);
    }
  });

  it('keeps generated story art within desktop package budgets', () => {
    const backgroundAssets = listPublicArtAssets('backgrounds');
    const portraitAssets = listPublicArtAssets('portraits');
    const svgAssets = [
      ...listPublicSvgAssets('chibi'),
      ...listPublicSvgAssets('portraits'),
      ...listPublicSvgAssets('ui'),
    ];
    const allAssets = [...backgroundAssets, ...portraitAssets, ...svgAssets];

    for (const assetPath of backgroundAssets) {
      expect(statSync(assetPath).size, `${assetPath} should stay below the background budget`)
        .toBeLessThanOrEqual(MAX_BACKGROUND_ASSET_BYTES);
    }

    for (const assetPath of portraitAssets) {
      expect(statSync(assetPath).size, `${assetPath} should stay below the portrait budget`)
        .toBeLessThanOrEqual(MAX_PORTRAIT_ASSET_BYTES);
    }

    const totalBytes = allAssets.reduce((sum, assetPath) => sum + statSync(assetPath).size, 0);
    expect(totalBytes).toBeLessThanOrEqual(MAX_TOTAL_STORY_ART_BYTES);
  });

  it('uses structurally valid PNG files for generated story art', () => {
    const allAssets = [
      ...listPublicArtAssets('backgrounds'),
      ...listPublicArtAssets('portraits'),
    ];

    for (const assetPath of allAssets) {
      const dimensions = readPngDimensions(assetPath);
      expect(dimensions.width, `${assetPath} should have a positive width`).toBeGreaterThan(0);
      expect(dimensions.height, `${assetPath} should have a positive height`).toBeGreaterThan(0);
    }
  });

  it('uses structurally valid SVG files for expanded UI and character art', () => {
    const allAssets = [
      ...listPublicSvgAssets('chibi'),
      ...listPublicSvgAssets('portraits'),
      ...listPublicSvgAssets('ui'),
    ];

    expect(allAssets.length).toBeGreaterThanOrEqual(25);

    for (const assetPath of allAssets) {
      const svg = readFileSync(assetPath, 'utf-8');
      expect(svg, `${assetPath} should contain an SVG root`).toContain('<svg');
      expect(svg, `${assetPath} should define a viewBox`).toContain('viewBox=');
      expect(svg, `${assetPath} should not be empty`).toMatch(/<\/svg>\s*$/);
    }
  });

  it('keeps the visual art manifest in sync with generated SVG files', () => {
    const artRoot = resolve(__dirname, '../../public/art');
    const manifest = readJson<ArtManifest>(resolve(artRoot, 'manifest.json'));
    const referencedAssets = [
      ...manifest.ui,
      ...manifest.chibi,
      ...manifest.portraits,
    ].sort();
    const actualAssets = [
      ...listPublicSvgAssets('chibi'),
      ...listPublicSvgAssets('portraits'),
      ...listPublicSvgAssets('ui'),
    ]
      .map((assetPath) => `./${relative(artRoot, assetPath).replace(/\\/g, '/')}`)
      .sort();

    expect(referencedAssets).toEqual(actualAssets);
    for (const assetPath of referencedAssets) {
      expect(existsSync(resolvePublicArtAsset(assetPath)), `${assetPath} should exist`).toBe(true);
    }
  });

  it('keeps story runtime PNG art in sync with the visual art manifest', () => {
    const artRoot = resolve(__dirname, '../../public/art');
    const manifest = readJson<ArtManifest>(resolve(artRoot, 'manifest.json'));
    const expectedBackgrounds = backgroundAssetKeys
      .map((backgroundKey) => `./backgrounds/${backgroundKey}.png`)
      .sort();
    const expectedStoryPortraits = Array.from(new Set(
      characters.flatMap((character) => Object.values(character.portraits))
        .filter((assetPath) => assetPath.endsWith('.png'))
        .map((assetPath) => assetPath.replace(/^\.\/art\//, './')),
    )).sort();

    expect(manifest.backgrounds).toEqual(expectedBackgrounds);
    expect(manifest.storyPortraits).toEqual(expectedStoryPortraits);

    for (const assetPath of [...manifest.backgrounds, ...manifest.storyPortraits]) {
      const filePath = resolvePublicArtAsset(assetPath);
      expect(existsSync(filePath), `${assetPath} should exist`).toBe(true);
      expect(statSync(filePath).size, `${assetPath} should not be empty`).toBeGreaterThan(0);
    }
  });

  it('keeps main menu runtime art in sync with the visual art manifest', () => {
    const artRoot = resolve(__dirname, '../../public/art');
    const manifest = readJson<ArtManifest>(resolve(artRoot, 'manifest.json'));
    const manifestAssets = new Set([
      ...manifest.ui,
      ...manifest.chibi,
      ...manifest.portraits,
    ]);
    const runtimeAssets = [
      mainMenuHeroAsset.src.replace(/^\.\/art\//, './'),
      ...mainMenuChibiCompanions.map((companion) => companion.src.replace(/^\.\/art\//, './')),
    ];

    for (const assetPath of runtimeAssets) {
      expect(manifestAssets.has(assetPath), `${assetPath} should be declared in public/art/manifest.json`)
        .toBe(true);
      expect(existsSync(resolvePublicArtAsset(assetPath)), `${assetPath} should exist`).toBe(true);
    }
  });
});
