/**
 * Content-wide checks for story art coverage.
 */

import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import { resolve } from 'path';
import { backgroundAssetKeys } from '../../src/assets/backgrounds';
import { portraitCharacterIds } from '../../src/assets/portraits';

const MAX_BACKGROUND_ASSET_BYTES = 3_000_000;
const MAX_PORTRAIT_ASSET_BYTES = 1_500_000;
const MAX_TOTAL_STORY_ART_BYTES = 42_000_000;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = index;

  for (let bit = 0; bit < 8; bit++) {
    value = (value & 1) === 1
      ? 0xedb88320 ^ (value >>> 1)
      : value >>> 1;
  }

  return value >>> 0;
});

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

function listPublicArtAssets(kind: 'backgrounds' | 'portraits'): readonly string[] {
  const artDir = resolve(__dirname, `../../public/art/${kind}`);

  return readdirSync(artDir)
    .filter((fileName) => fileName.endsWith('.png'))
    .sort()
    .map((fileName) => resolve(artDir, fileName));
}

function calculatePngCrc(bytes: Buffer): number {
  let crc = 0xffffffff;

  for (const byte of bytes) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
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
      expect(existsSync(resolvePublicAsset(portraitPath ?? ''))).toBe(true);
    }
  });

  it('keeps generated story art within desktop package budgets', () => {
    const backgroundAssets = listPublicArtAssets('backgrounds');
    const portraitAssets = listPublicArtAssets('portraits');
    const allAssets = [...backgroundAssets, ...portraitAssets];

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
});
