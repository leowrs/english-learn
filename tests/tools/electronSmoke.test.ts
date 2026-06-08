import { pathToFileURL } from 'node:url';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  assertPackagedAssetsLoad,
  assertContentCounts,
  buildAssetChecksFromManifests,
  formatFailedAssetLoads,
  isCliEntrypoint,
  parseAssetManifest,
  runElectronSmoke,
  type AssetLoadResult,
} from '../../tools/electron-smoke.mjs';

function withTempDir<T>(callback: (directory: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), 'wkc-electron-smoke-'));
  try {
    return callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

interface PublicAudioManifest {
  readonly bgm: readonly { readonly file: string }[];
  readonly sfx: readonly { readonly file: string }[];
}

interface PublicArtManifest {
  readonly ui: readonly string[];
  readonly chibi: readonly string[];
  readonly portraits: readonly string[];
  readonly backgrounds: readonly string[];
  readonly storyPortraits: readonly string[];
}

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf-8')) as T;
}

function normalizeManifestPath(assetPath: string): string {
  return assetPath.replace(/^\.\//, '');
}

describe('electron-smoke helpers', () => {
  it('accepts packaged menu text only when all content counts are present and non-zero', () => {
    expect(() =>
      assertContentCounts('Story Chapters 200 grammar, 20 reading, 4000 vocab, 120 cloze, 80 listening'),
    ).not.toThrow();

    expect(() =>
      assertContentCounts('Story Chapters 200 grammar, 20 reading, 0 vocab, 120 cloze, 80 listening'),
    ).toThrow(/Expected packaged content counts to be non-zero/);

    expect(() => assertContentCounts('Story Chapters content unavailable')).toThrow(
      /Could not find content counts on the main menu/,
    );
  });

  it('parses valid asset manifests and reports malformed JSON with manifest context', () => {
    expect(parseAssetManifest('{"bgm":[]}', './assets/audio/manifest.json')).toEqual({ bgm: [] });

    expect(() => parseAssetManifest('{broken', './assets/audio/manifest.json')).toThrow(
      /Could not parse packaged asset manifest .*assets\/audio\/manifest\.json/,
    );
  });

  it('enumerates audio and art assets relative to their packaged manifest URLs', () => {
    const checks = buildAssetChecksFromManifests({
      audioManifest: {
        bgm: [{ file: './bgm/main-menu.mp3' }],
        sfx: [{ file: './sfx/correct.wav' }],
      },
      audioManifestUrl: 'file:///app/assets/audio/manifest.json',
      artManifest: {
        backgrounds: ['./backgrounds/library.png'],
        ui: ['./ui/main-menu-hero.svg'],
        chibi: ['./chibi/shenhe.svg'],
        portraits: ['./portraits/shenhe-smile.svg'],
        storyPortraits: ['./portraits/shenhe-default.png'],
      },
      artManifestUrl: 'file:///app/art/manifest.json',
    });

    expect(checks).toEqual([
      {
        assetPath: './assets/audio/bgm/main-menu.mp3',
        url: 'file:///app/assets/audio/bgm/main-menu.mp3',
      },
      {
        assetPath: './assets/audio/sfx/correct.wav',
        url: 'file:///app/assets/audio/sfx/correct.wav',
      },
      {
        assetPath: './art/ui/main-menu-hero.svg',
        url: 'file:///app/art/ui/main-menu-hero.svg',
      },
      {
        assetPath: './art/chibi/shenhe.svg',
        url: 'file:///app/art/chibi/shenhe.svg',
      },
      {
        assetPath: './art/portraits/shenhe-smile.svg',
        url: 'file:///app/art/portraits/shenhe-smile.svg',
      },
      {
        assetPath: './art/backgrounds/library.png',
        url: 'file:///app/art/backgrounds/library.png',
      },
      {
        assetPath: './art/portraits/shenhe-default.png',
        url: 'file:///app/art/portraits/shenhe-default.png',
      },
    ]);
  });

  it('enumerates every asset declared by the public audio and art manifests', () => {
    const audioManifest = readJson<PublicAudioManifest>(
      resolve('public/assets/audio/manifest.json'),
    );
    const artManifest = readJson<PublicArtManifest>(resolve('public/art/manifest.json'));
    const checks = buildAssetChecksFromManifests({
      audioManifest,
      audioManifestUrl: 'file:///app/assets/audio/manifest.json',
      artManifest,
      artManifestUrl: 'file:///app/art/manifest.json',
    });
    const expectedAssetPaths = [
      ...audioManifest.bgm.map((entry) => `./assets/audio/${normalizeManifestPath(entry.file)}`),
      ...audioManifest.sfx.map((entry) => `./assets/audio/${normalizeManifestPath(entry.file)}`),
      ...artManifest.ui.map((entry) => `./art/${normalizeManifestPath(entry)}`),
      ...artManifest.chibi.map((entry) => `./art/${normalizeManifestPath(entry)}`),
      ...artManifest.portraits.map((entry) => `./art/${normalizeManifestPath(entry)}`),
      ...artManifest.backgrounds.map((entry) => `./art/${normalizeManifestPath(entry)}`),
      ...artManifest.storyPortraits.map((entry) => `./art/${normalizeManifestPath(entry)}`),
    ].sort();

    expect(checks.map((check) => check.assetPath).sort()).toEqual(expectedAssetPaths);
    expect(new Set(checks.map((check) => check.url)).size).toBe(checks.length);
  });

  it('rejects malformed manifest asset entries before fetch diagnostics get ambiguous', () => {
    expect(() =>
      buildAssetChecksFromManifests({
        audioManifest: { bgm: [{ file: './bgm/main-menu.mp3' }], sfx: [{ id: 'correct' }] },
        audioManifestUrl: 'file:///app/assets/audio/manifest.json',
        artManifest: { ui: ['./ui/main-menu-hero.svg'] },
        artManifestUrl: 'file:///app/art/manifest.json',
      }),
    ).toThrow(/Invalid packaged audio manifest entry at sfx\[0\]\.file/);

    expect(() =>
      buildAssetChecksFromManifests({
        audioManifest: { bgm: [], sfx: [] },
        audioManifestUrl: 'file:///app/assets/audio/manifest.json',
        artManifest: { ui: [42] },
        artManifestUrl: 'file:///app/art/manifest.json',
      }),
    ).toThrow(/Invalid packaged art manifest entry at ui\[0\]/);
  });

  it('rejects packaged manifests that are missing expected asset sections', () => {
    expect(() =>
      buildAssetChecksFromManifests({
        audioManifest: { bgm: [] },
        audioManifestUrl: 'file:///app/assets/audio/manifest.json',
        artManifest: {
          backgrounds: [],
          chibi: [],
          portraits: [],
          storyPortraits: [],
          ui: [],
        },
        artManifestUrl: 'file:///app/art/manifest.json',
      }),
    ).toThrow(/Invalid packaged audio manifest: missing sfx section/);

    expect(() =>
      buildAssetChecksFromManifests({
        audioManifest: { bgm: [], sfx: [] },
        audioManifestUrl: 'file:///app/assets/audio/manifest.json',
        artManifest: {
          chibi: [],
          portraits: [],
          storyPortraits: [],
          ui: [],
        },
        artManifestUrl: 'file:///app/art/manifest.json',
      }),
    ).toThrow(/Invalid packaged art manifest: missing backgrounds section/);
  });

  it('formats failed packaged asset loads with the exact path, status, byte count, and URL', () => {
    const failed: AssetLoadResult[] = [
      {
        assetPath: './assets/audio/bgm/missing.mp3',
        bytes: 0,
        ok: false,
        status: 404,
        url: 'file:///app/assets/audio/bgm/missing.mp3',
      },
    ];

    expect(formatFailedAssetLoads(failed)).toContain(
      './assets/audio/bgm/missing.mp3 (status 404, 0 bytes) file:///app/assets/audio/bgm/missing.mp3',
    );
  });

  it('passes manifest-derived asset checks into the packaged window fetch evaluation', async () => {
    const evaluatedChecks: unknown[] = [];
    const fakeWindow = {
      evaluate: async <T>(_: unknown, argument?: unknown): Promise<T> => {
        if (argument === undefined) {
          return {
            audioManifest: {
              response: {
                assetPath: './assets/audio/manifest.json',
                bytes: 42,
                ok: true,
                status: 200,
                url: 'file:///app/assets/audio/manifest.json',
              },
              text: JSON.stringify({
                bgm: [{ file: './bgm/main-menu.mp3' }],
                sfx: [],
              }),
              url: 'file:///app/assets/audio/manifest.json',
            },
            artManifest: {
              response: {
                assetPath: './art/manifest.json',
                bytes: 42,
                ok: true,
                status: 200,
                url: 'file:///app/art/manifest.json',
              },
              text: JSON.stringify({
                backgrounds: ['./backgrounds/library.png'],
                chibi: ['./chibi/shenhe.svg'],
                portraits: [],
                storyPortraits: ['./portraits/shenhe-default.png'],
                ui: [],
              }),
              url: 'file:///app/art/manifest.json',
            },
          } as T;
        }

        if (!Array.isArray(argument)) {
          throw new Error('Expected asset checks to be passed into window.evaluate');
        }

        evaluatedChecks.push(...argument);
        return argument.map((check) => ({
          ...check,
          bytes: 16,
          ok: true,
          status: 200,
        })) as T;
      },
    };

    await assertPackagedAssetsLoad(fakeWindow);

    expect(evaluatedChecks).toEqual([
      {
        assetPath: './assets/audio/bgm/main-menu.mp3',
        url: 'file:///app/assets/audio/bgm/main-menu.mp3',
      },
      {
        assetPath: './art/chibi/shenhe.svg',
        url: 'file:///app/art/chibi/shenhe.svg',
      },
      {
        assetPath: './art/backgrounds/library.png',
        url: 'file:///app/art/backgrounds/library.png',
      },
      {
        assetPath: './art/portraits/shenhe-default.png',
        url: 'file:///app/art/portraits/shenhe-default.png',
      },
    ]);
  });

  it('does not rely on Node-side closures inside packaged window evaluations', async () => {
    const fetches: string[] = [];
    const fakeResponses: Record<string, { body: string; ok: boolean; status: number }> = {
      'file:///app/assets/audio/manifest.json': {
        body: JSON.stringify({
          bgm: [{ file: './bgm/main-menu.mp3' }],
          sfx: [],
        }),
        ok: true,
        status: 200,
      },
      'file:///app/art/manifest.json': {
        body: JSON.stringify({
          backgrounds: ['./backgrounds/library.png'],
          chibi: ['./chibi/shenhe.svg'],
          portraits: [],
          storyPortraits: ['./portraits/shenhe-default.png'],
          ui: [],
        }),
        ok: true,
        status: 200,
      },
      'file:///app/assets/audio/bgm/main-menu.mp3': {
        body: 'audio-bytes',
        ok: true,
        status: 200,
      },
      'file:///app/art/chibi/shenhe.svg': {
        body: '<svg />',
        ok: true,
        status: 200,
      },
      'file:///app/art/backgrounds/library.png': {
        body: 'png-background-bytes',
        ok: true,
        status: 200,
      },
      'file:///app/art/portraits/shenhe-default.png': {
        body: 'png-portrait-bytes',
        ok: true,
        status: 200,
      },
    };
    const fakeWindow = {
      evaluate: async <T>(callback: unknown, argument?: unknown): Promise<T> => {
        const fn = typeof callback === 'function' ? callback.toString() : '';
        const runInPage = new Function(
          'document',
          'fetch',
          'argument',
          `return (${fn})(argument);`,
        );
        const fetch = async (url: string) => {
          fetches.push(url);
          const response = fakeResponses[url];
          if (!response) {
            throw new Error(`Unexpected fetch: ${url}`);
          }

          return {
            arrayBuffer: async () => new TextEncoder().encode(response.body).buffer,
            ok: response.ok,
            status: response.status,
            text: async () => response.body,
          };
        };

        return runInPage({ baseURI: 'file:///app/index.html' }, fetch, argument) as Promise<T>;
      },
    };

    await assertPackagedAssetsLoad(fakeWindow);

    expect(fetches).toEqual([
      'file:///app/assets/audio/manifest.json',
      'file:///app/art/manifest.json',
      'file:///app/assets/audio/bgm/main-menu.mp3',
      'file:///app/art/chibi/shenhe.svg',
      'file:///app/art/backgrounds/library.png',
      'file:///app/art/portraits/shenhe-default.png',
    ]);
  });

  it('formats manifest fetch rejections as packaged asset load failures', async () => {
    const fakeWindow = {
      evaluate: async <T>(callback: unknown, argument?: unknown): Promise<T> => {
        if (argument !== undefined) {
          throw new Error('Unexpected second evaluate after manifest failure');
        }

        const fn = typeof callback === 'function' ? callback.toString() : '';
        const runInPage = new Function(
          'document',
          'fetch',
          'argument',
          `return (${fn})(argument);`,
        );
        const fetch = async (url: string) => {
          if (url.endsWith('/assets/audio/manifest.json')) {
            throw new Error('file protocol blocked');
          }

          return {
            ok: true,
            status: 200,
            text: async () => JSON.stringify({ chibi: [], portraits: [], ui: [] }),
          };
        };

        return runInPage({ baseURI: 'file:///app/index.html' }, fetch, argument) as Promise<T>;
      },
    };

    await expect(assertPackagedAssetsLoad(fakeWindow)).rejects.toThrow(
      /Packaged assets failed to load:[\s\S]*\.\/assets\/audio\/manifest\.json[\s\S]*file protocol blocked/,
    );
  });

  it('formats asset fetch rejections as packaged asset load failures', async () => {
    const fakeResponses: Record<string, { body: string; ok: boolean; status: number }> = {
      'file:///app/assets/audio/manifest.json': {
        body: JSON.stringify({
          bgm: [{ file: './bgm/main-menu.mp3' }],
          sfx: [],
        }),
        ok: true,
        status: 200,
      },
      'file:///app/art/manifest.json': {
        body: JSON.stringify({
          backgrounds: [],
          chibi: [],
          portraits: [],
          storyPortraits: [],
          ui: [],
        }),
        ok: true,
        status: 200,
      },
    };
    const fakeWindow = {
      evaluate: async <T>(callback: unknown, argument?: unknown): Promise<T> => {
        const fn = typeof callback === 'function' ? callback.toString() : '';
        const runInPage = new Function(
          'document',
          'fetch',
          'argument',
          `return (${fn})(argument);`,
        );
        const fetch = async (url: string) => {
          if (url.endsWith('/bgm/main-menu.mp3')) {
            throw new Error('audio fetch blocked');
          }

          const response = fakeResponses[url];
          if (!response) {
            throw new Error(`Unexpected fetch: ${url}`);
          }

          return {
            arrayBuffer: async () => new TextEncoder().encode(response.body).buffer,
            ok: response.ok,
            status: response.status,
            text: async () => response.body,
          };
        };

        return runInPage({ baseURI: 'file:///app/index.html' }, fetch, argument) as Promise<T>;
      },
    };

    await expect(assertPackagedAssetsLoad(fakeWindow)).rejects.toThrow(
      /Packaged assets failed to load:[\s\S]*\.\/assets\/audio\/bgm\/main-menu\.mp3[\s\S]*audio fetch blocked/,
    );
  });

  it('recognizes direct CLI execution for Windows paths', () => {
    const scriptPath = resolve('tools/electron-smoke.mjs');
    const importMetaUrl = pathToFileURL(scriptPath).href;

    expect(isCliEntrypoint(importMetaUrl, scriptPath)).toBe(true);
    expect(isCliEntrypoint(importMetaUrl, undefined)).toBe(false);
  });

  it('fails before launching Electron when the packaged app bundle is missing', async () => {
    await expect(
      runElectronSmoke({
        log: () => undefined,
        packagedAppPath: join('release', 'missing-app.asar'),
        packagedContentRoot: join('release', 'missing-content'),
      }),
    ).rejects.toThrow(/Packaged app bundle not found:/);
  });

  it('fails before launching Electron when packaged content is missing', async () => {
    await withTempDir(async (directory) => {
      const packagedAppPath = join(directory, 'app.asar');
      writeFileSync(packagedAppPath, '', 'utf-8');

      await expect(
        runElectronSmoke({
          log: () => undefined,
          packagedAppPath,
          packagedContentRoot: join(directory, 'missing-content'),
        }),
      ).rejects.toThrow(/Packaged content directory not found:/);
    });
  });
});
