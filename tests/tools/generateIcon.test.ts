import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  createIcoBuffer,
  createPixelBuffer,
  isCliEntrypoint,
  runIconGeneration,
  writeIcon,
} from '../../tools/generate-icon.mjs';

function withTempDir<T>(callback: (directory: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), 'wkc-icon-'));
  try {
    return callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe('generate-icon helpers', () => {
  it('creates a 32-bit BGRA pixel buffer with non-empty painted pixels', () => {
    const pixels = createPixelBuffer(16);

    expect(pixels.length).toBe(16 * 16 * 4);
    const alphaValues = Array.from({ length: 16 * 16 }, (_, index) => pixels[index * 4 + 3]);
    expect(alphaValues.some((alpha) => alpha === 255)).toBe(true);
    expect(alphaValues.some((alpha) => alpha === 0)).toBe(true);
  });

  it('creates a single-image ICO with 256px dimensions encoded according to the ICO format', () => {
    const icon = createIcoBuffer(256);
    const imageSize = icon.readUInt32LE(14);
    const imageOffset = icon.readUInt32LE(18);

    expect(icon.readUInt16LE(0)).toBe(0);
    expect(icon.readUInt16LE(2)).toBe(1);
    expect(icon.readUInt16LE(4)).toBe(1);
    expect(icon.readUInt8(6)).toBe(0);
    expect(icon.readUInt8(7)).toBe(0);
    expect(icon.readUInt16LE(10)).toBe(1);
    expect(icon.readUInt16LE(12)).toBe(32);
    expect(imageOffset).toBe(22);
    expect(icon.length).toBe(imageOffset + imageSize);
    expect(icon.readUInt32LE(imageOffset)).toBe(40);
    expect(icon.readInt32LE(imageOffset + 4)).toBe(256);
    expect(icon.readInt32LE(imageOffset + 8)).toBe(512);
    expect(icon.readUInt16LE(imageOffset + 12)).toBe(1);
    expect(icon.readUInt16LE(imageOffset + 14)).toBe(32);
  });

  it('writes an icon to a nested target path', () => {
    withTempDir((directory) => {
      const iconPath = join(directory, 'nested', 'icon.ico');

      writeIcon(iconPath, { size: 32 });

      const icon = readFileSync(iconPath);
      expect(icon.readUInt8(6)).toBe(32);
      expect(icon.readUInt8(7)).toBe(32);
    });
  });

  it('runs icon generation with an injectable target path and logger', () => {
    withTempDir((directory) => {
      const messages: string[] = [];
      const iconPath = join(directory, 'assets', 'icon.ico');

      runIconGeneration({ iconPath, log: (message) => messages.push(message), size: 32 });

      expect(readFileSync(iconPath).length).toBeGreaterThan(0);
      expect(messages).toEqual([`Generated icon: ${iconPath}`]);
    });
  });

  it('recognizes direct CLI execution for Windows paths', () => {
    const scriptPath = resolve('tools/generate-icon.mjs');
    const importMetaUrl = pathToFileURL(scriptPath).href;

    expect(isCliEntrypoint(importMetaUrl, scriptPath)).toBe(true);
    expect(isCliEntrypoint(importMetaUrl, undefined)).toBe(false);
  });

  it('does not generate the repository icon when imported by another Node process', () => {
    withTempDir((directory) => {
      const repoIconPath = resolve('assets/icon.ico');
      const beforeMtime = existsSync(repoIconPath) ? statSync(repoIconPath).mtimeMs : null;
      const scriptUrl = pathToFileURL(resolve('tools/generate-icon.mjs')).href;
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
      expect(result.stdout).not.toContain('Generated icon');
      expect(existsSync(join(directory, 'assets', 'icon.ico'))).toBe(false);
      const afterMtime = existsSync(repoIconPath) ? statSync(repoIconPath).mtimeMs : null;
      expect(afterMtime).toBe(beforeMtime);
    });
  });
});
