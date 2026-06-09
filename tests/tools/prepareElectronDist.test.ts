import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  copyJsArtifactToCjs,
  isCliEntrypoint,
  prepareElectronDist,
} from '../../tools/prepare-electron-dist.mjs';

function withTempDir<T>(callback: (directory: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), 'wkc-electron-dist-'));
  try {
    return callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

describe('prepare-electron-dist', () => {
  it('copies a built JavaScript artifact to CommonJS and rewrites sourcemap references', () => {
    withTempDir((distElectronDir) => {
      writeFileSync(join(distElectronDir, 'main.js'), '//# sourceMappingURL=main.js.map\n', 'utf-8');
      writeFileSync(join(distElectronDir, 'main.js.map'), '{"version":3}\n', 'utf-8');

      copyJsArtifactToCjs(distElectronDir, 'main');

      expect(readFileSync(join(distElectronDir, 'main.cjs'), 'utf-8')).toBe(
        '//# sourceMappingURL=main.cjs.map\n',
      );
      expect(readFileSync(join(distElectronDir, 'main.cjs.map'), 'utf-8')).toBe('{"version":3}\n');
    });
  });

  it('throws a clear error when an expected Electron build artifact is missing', () => {
    withTempDir((distElectronDir) => {
      expect(() => copyJsArtifactToCjs(distElectronDir, 'preload')).toThrow(
        /Electron build artifact not found:/,
      );
    });
  });

  it('prepares main and preload artifacts together', () => {
    withTempDir((distElectronDir) => {
      writeFileSync(join(distElectronDir, 'main.js'), 'main.js.map', 'utf-8');
      writeFileSync(join(distElectronDir, 'preload.js'), 'preload.js.map', 'utf-8');

      prepareElectronDist(distElectronDir);

      expect(readFileSync(join(distElectronDir, 'main.cjs'), 'utf-8')).toBe('main.cjs.map');
      expect(readFileSync(join(distElectronDir, 'preload.cjs'), 'utf-8')).toBe('preload.cjs.map');
    });
  });

  it('recognizes direct CLI execution for absolute and relative script paths', () => {
    const scriptPath = resolve('tools/prepare-electron-dist.mjs');
    const importMetaUrl = pathToFileURL(scriptPath).href;

    expect(isCliEntrypoint(importMetaUrl, scriptPath)).toBe(true);
    expect(isCliEntrypoint(importMetaUrl, 'tools/prepare-electron-dist.mjs')).toBe(true);
  });

  it('does not treat unrelated imports as CLI execution', () => {
    const scriptPath = resolve('tools/prepare-electron-dist.mjs');
    const importMetaUrl = pathToFileURL(scriptPath).href;

    expect(isCliEntrypoint(importMetaUrl, resolve('tools/other-script.mjs'))).toBe(false);
    expect(isCliEntrypoint(importMetaUrl, undefined)).toBe(false);
  });
});
