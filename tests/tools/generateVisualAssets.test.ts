import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import {
  buildVisualArtManifest,
  getStoryBackgroundAssetPaths,
  getStoryPortraitAssetPaths,
  getVisualAssetCharacterIds,
  getVisualAssetPortraitVariants,
  isCliEntrypoint,
  runVisualAssetGeneration,
} from '../../tools/generate-visual-assets.mjs';

function withTempDir<T>(callback: (directory: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), 'wkc-visual-assets-'));
  try {
    return callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe('generate-visual-assets helpers', () => {
  it('builds the visual art manifest from the canonical character and portrait variant sets', () => {
    const characterIds = getVisualAssetCharacterIds();
    const portraitVariants = getVisualAssetPortraitVariants();

    expect(characterIds).toEqual(['shenhe', 'luyan', 'suwan', 'jibai', 'peizheng']);
    expect(buildVisualArtManifest({ characterIds, portraitVariants })).toEqual({
      source: 'local-svg-generator',
      note: 'Paths are relative to this manifest file under public/art.',
      ui: ['./ui/main-menu-hero.svg'],
      chibi: [
        './chibi/shenhe.svg',
        './chibi/luyan.svg',
        './chibi/suwan.svg',
        './chibi/jibai.svg',
        './chibi/peizheng.svg',
      ],
      portraits: [
        './portraits/shenhe-smile.svg',
        './portraits/shenhe-happy.svg',
        './portraits/shenhe-worried.svg',
        './portraits/shenhe-thinking.svg',
        './portraits/shenhe-surprised.svg',
        './portraits/luyan-grin.svg',
        './portraits/luyan-confident.svg',
        './portraits/luyan-surprised.svg',
        './portraits/luyan-smile.svg',
        './portraits/suwan-smirk.svg',
        './portraits/suwan-surprised.svg',
        './portraits/suwan-worried.svg',
        './portraits/suwan-sad.svg',
        './portraits/jibai-cold.svg',
        './portraits/jibai-interested.svg',
        './portraits/jibai-happy.svg',
        './portraits/jibai-sad.svg',
        './portraits/jibai-surprised.svg',
        './portraits/jibai-thoughtful.svg',
        './portraits/peizheng-happy.svg',
        './portraits/peizheng-sad.svg',
        './portraits/peizheng-thoughtful.svg',
        './portraits/peizheng-worried.svg',
      ],
      backgrounds: [
        './backgrounds/academy-hall.png',
        './backgrounds/courtyard.png',
        './backgrounds/dormitory.png',
        './backgrounds/final-word-chamber.png',
        './backgrounds/forbidden-archive.png',
        './backgrounds/garden.png',
        './backgrounds/gate-entrance.png',
        './backgrounds/library.png',
        './backgrounds/study-hall.png',
        './backgrounds/subjunctive-gate.png',
      ],
      storyPortraits: [
        './portraits/jibai-angry.png',
        './portraits/jibai-default.png',
        './portraits/jibai-determined.png',
        './portraits/luyan-angry.png',
        './portraits/luyan-default.png',
        './portraits/luyan-excited.png',
        './portraits/luyan-worried.png',
        './portraits/peizheng-default.png',
        './portraits/peizheng-enigmatic.png',
        './portraits/peizheng-serious.png',
        './portraits/shenhe-default.png',
        './portraits/shenhe-serious.png',
        './portraits/suwan-default.png',
        './portraits/suwan-happy.png',
        './portraits/suwan-stern.png',
        './portraits/suwan-thoughtful.png',
      ],
    });
    expect(buildVisualArtManifest({
      characterIds,
      portraitVariants,
      backgroundAssets: ['./backgrounds/custom.png'],
      storyPortraitAssets: ['./portraits/custom.png'],
    })).toEqual(expect.objectContaining({
      backgrounds: ['./backgrounds/custom.png'],
      storyPortraits: ['./portraits/custom.png'],
    }));
    expect(getStoryBackgroundAssetPaths()).toHaveLength(10);
    expect(getStoryPortraitAssetPaths()).toHaveLength(16);
  });

  it('does not generate visual assets when imported by another Node process', () => {
    withTempDir((directory) => {
      const watchedRepoAssetPaths = [
        resolve('public/art/ui/main-menu-hero.svg'),
        resolve('public/art/manifest.json'),
        resolve('public/art/chibi/shenhe.svg'),
        resolve('public/art/portraits/jibai-thoughtful.svg'),
      ];
      const beforeMtimes = watchedRepoAssetPaths.map((assetPath) =>
        existsSync(assetPath) ? statSync(assetPath).mtimeMs : null,
      );
      const scriptUrl = pathToFileURL(resolve('tools/generate-visual-assets.mjs')).href;
      const result = spawnSync(
        process.execPath,
        ['--input-type=module', '--eval', `await import(${JSON.stringify(scriptUrl)});`],
        {
          cwd: directory,
          encoding: 'utf-8',
        },
      );

      expect(result.status).toBe(0);
      expect(result.stderr).toBe('');
      expect(result.stdout).not.toContain('Generated');
      expect(existsSync(join(directory, 'public', 'art'))).toBe(false);
      const afterMtimes = watchedRepoAssetPaths.map((assetPath) =>
        existsSync(assetPath) ? statSync(assetPath).mtimeMs : null,
      );
      expect(afterMtimes).toEqual(beforeMtimes);
    });
  });

  it('recognizes direct CLI execution for Windows paths', () => {
    const scriptPath = resolve('tools/generate-visual-assets.mjs');
    const importMetaUrl = pathToFileURL(scriptPath).href;

    expect(isCliEntrypoint(importMetaUrl, scriptPath)).toBe(true);
    expect(isCliEntrypoint(importMetaUrl, undefined)).toBe(false);
  });

  it('generates SVG assets and a newline-terminated manifest in the target art root', () => {
    withTempDir((directory) => {
      const artRoot = join(directory, 'art');

      runVisualAssetGeneration({
        artRoot,
        log: () => undefined,
      });

      expect(readFileSync(join(artRoot, 'ui', 'main-menu-hero.svg'), 'utf-8')).toContain('<svg');
      expect(readFileSync(join(artRoot, 'chibi', 'shenhe.svg'), 'utf-8')).toContain('Shen He chibi');
      expect(readFileSync(join(artRoot, 'portraits', 'jibai-thoughtful.svg'), 'utf-8')).toContain(
        'Ji Bai thoughtful portrait',
      );

      const manifestText = readFileSync(join(artRoot, 'manifest.json'), 'utf-8');
      expect(manifestText.endsWith('\n')).toBe(true);
      expect(JSON.parse(manifestText)).toEqual(
        buildVisualArtManifest({
          characterIds: getVisualAssetCharacterIds(),
          portraitVariants: getVisualAssetPortraitVariants(),
        }),
      );
    });
  });
});
