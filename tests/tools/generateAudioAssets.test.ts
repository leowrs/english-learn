import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import {
  buildAudioAssetManifest,
  isCliEntrypoint,
  runAudioAssetGeneration,
  writeAudioAssetManifest,
} from '../../tools/generate-audio-assets.mjs';
import { buildPublicAudioManifest } from '../../src/systems/audio/audioAssets';
import audioAssetMetadata from '../../src/systems/audio/audioAssetMetadata.json';

function withTempDir<T>(callback: (directory: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), 'wkc-audio-assets-'));
  try {
    return callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

const metadata = {
  source: 'mixed',
  note: 'Preserve BGM unless explicitly requested.',
  bgm: [
    {
      file: './bgm/main-menu.mp3',
      id: 'main-menu',
      prompt: 'menu',
      source: 'gemini-web-lyria',
      title: 'Menu',
    },
  ],
  sfx: [
    {
      file: './sfx/correct.wav',
      id: 'correct',
      prompt: 'correct',
      source: 'local-procedural-generator',
    },
  ],
};

describe('generate-audio-assets helpers', () => {
  it('builds the same default manifest as the canonical runtime audio metadata', () => {
    expect(buildAudioAssetManifest(audioAssetMetadata)).toEqual(
      buildPublicAudioManifest({ includeBgm: false }),
    );
  });

  it('builds the public manifest without replacing Gemini BGM sources by default', () => {
    expect(buildAudioAssetManifest(metadata)).toEqual({
      source: 'mixed',
      note: 'Preserve BGM unless explicitly requested.',
      bgm: [
        {
          file: './bgm/main-menu.mp3',
          id: 'main-menu',
          prompt: 'menu',
          source: 'gemini-web-lyria',
          title: 'Menu',
        },
      ],
      sfx: [
        {
          file: './sfx/correct.wav',
          id: 'correct',
          prompt: 'correct',
          source: 'local-procedural-generator',
        },
      ],
    });
  });

  it('marks BGM as local procedural only when includeBgm is explicit', () => {
    const manifest = buildAudioAssetManifest(metadata, { includeBgm: true });

    expect(manifest.bgm).toEqual([
      {
        file: './bgm/main-menu.mp3',
        id: 'main-menu',
        prompt: 'menu',
        source: 'local-procedural-generator',
        title: 'Menu',
      },
    ]);
  });

  it('writes a stable newline-terminated audio manifest without generating audio files', () => {
    withTempDir((directory) => {
      writeAudioAssetManifest(directory, metadata, { includeBgm: false });

      const manifestText = readFileSync(join(directory, 'manifest.json'), 'utf-8');
      expect(manifestText.endsWith('\n')).toBe(true);
      expect(JSON.parse(manifestText)).toEqual(buildAudioAssetManifest(metadata));
    });
  });

  it('recognizes direct CLI execution for Windows paths', () => {
    const scriptPath = resolve('tools/generate-audio-assets.mjs');
    const importMetaUrl = pathToFileURL(scriptPath).href;

    expect(isCliEntrypoint(importMetaUrl, scriptPath)).toBe(true);
    expect(isCliEntrypoint(importMetaUrl, undefined)).toBe(false);
  });

  it('does not generate assets when imported by another Node process', () => {
    withTempDir((directory) => {
      const scriptUrl = pathToFileURL(resolve('tools/generate-audio-assets.mjs')).href;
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
      expect(existsSync(join(directory, 'public', 'assets', 'audio'))).toBe(false);
    });
  });

  it('generates SFX and the manifest without replacing BGM by default', () => {
    withTempDir((directory) => {
      const audioRoot = join(directory, 'audio');
      const metadataPath = join(directory, 'metadata.json');
      mkdirSync(audioRoot, { recursive: true });
      writeFileSync(metadataPath, JSON.stringify(metadata), 'utf-8');

      runAudioAssetGeneration({
        audioRoot,
        includeBgm: false,
        log: () => undefined,
        metadataPath,
      });

      const manifest = JSON.parse(readFileSync(join(audioRoot, 'manifest.json'), 'utf-8'));
      expect(manifest.bgm[0].source).toBe('gemini-web-lyria');
      expect(existsSync(join(audioRoot, 'sfx', 'correct.wav'))).toBe(true);
      expect(existsSync(join(audioRoot, 'bgm', 'main-menu.mp3'))).toBe(false);
    });
  });
});
