import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isCliEntrypoint } from '../../tools/cli-entrypoint.mjs';

const toolEntrypointFiles = [
  'tools/electron-smoke.mjs',
  'tools/generate-audio-assets.mjs',
  'tools/generate-visual-assets.mjs',
] as const;

describe('CLI entrypoint helper', () => {
  it('recognizes absolute and relative invocations of the same script', () => {
    const scriptPath = resolve('tools/generate-icon.mjs');
    const importMetaUrl = pathToFileURL(scriptPath).href;

    expect(isCliEntrypoint(importMetaUrl, scriptPath)).toBe(true);
    expect(isCliEntrypoint(importMetaUrl, 'tools/generate-icon.mjs')).toBe(true);
    expect(isCliEntrypoint(importMetaUrl, resolve('tools/other-script.mjs'))).toBe(false);
    expect(isCliEntrypoint(importMetaUrl, undefined)).toBe(false);
  });

  it('keeps MJS tools on the shared entrypoint helper instead of local copies', () => {
    for (const filePath of toolEntrypointFiles) {
      const source = readFileSync(resolve(filePath), 'utf-8');

      expect(source, filePath).toContain("from './cli-entrypoint.mjs'");
      expect(source, filePath).not.toMatch(/export function isCliEntrypoint/);
    }
  });
});
