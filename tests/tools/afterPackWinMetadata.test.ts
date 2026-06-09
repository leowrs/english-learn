import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  assertWindowsMetadataFilesExist,
  buildWindowsMetadataRceditArgs,
  getRceditPathForArch,
  isCliEntrypoint,
} from '../../tools/after-pack-win-metadata.mjs';

function withTempDir<T>(callback: (directory: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), 'wkc-after-pack-'));
  try {
    return callback(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function readSource(): string {
  return readFileSync(resolve('tools/after-pack-win-metadata.mjs'), 'utf-8');
}

describe('after-pack-win-metadata', () => {
  it('can be imported without running the afterPack hook', async () => {
    const module = await import('../../tools/after-pack-win-metadata.mjs');

    expect(typeof module.default).toBe('function');
    expect(typeof module.buildWindowsMetadataRceditArgs).toBe('function');
    expect(typeof module.isCliEntrypoint).toBe('function');
  });

  it('defers loading electron-builder internals until the afterPack hook runs', () => {
    const source = readSource();
    const topLevelPrelude = source.slice(0, source.indexOf('function runRcedit'));

    expect(topLevelPrelude).not.toContain('app-builder-lib/out/toolsets/windows.js');
  });

  it('recognizes the script entrypoint without affecting electron-builder afterPack imports', () => {
    const scriptPath = resolve('tools/after-pack-win-metadata.mjs');
    const importMetaUrl = pathToFileURL(scriptPath).href;

    expect(isCliEntrypoint(importMetaUrl, scriptPath)).toBe(true);
    expect(isCliEntrypoint(importMetaUrl, join('tools', 'after-pack-win-metadata.mjs'))).toBe(true);
    expect(isCliEntrypoint(importMetaUrl, undefined)).toBe(false);
    expect(isCliEntrypoint(importMetaUrl, resolve('tools/other-script.mjs'))).toBe(false);
  });

  it.skipIf(process.platform !== 'win32')('recognizes equivalent Windows file URLs and paths', () => {
    expect(isCliEntrypoint(
      'file:///E:/project/english_learn/tools/after-pack-win-metadata.mjs',
      'E:\\project\\english_learn\\tools\\after-pack-win-metadata.mjs',
    )).toBe(true);
  });

  it('builds deterministic rcedit arguments for required and optional Windows metadata', () => {
    const args = buildWindowsMetadataRceditArgs({
      appOutDir: join('release', 'win-unpacked'),
      appInfo: {
        buildVersion: '1.2.3.4',
        companyName: 'Word Keepers Studio',
        copyright: 'Copyright 2026',
        getVersionInWeirdWindowsForm: () => '1.2.3.4',
        productFilename: 'Word Keepers Chronicle',
        productName: "The Word Keeper's Chronicle",
        shortVersion: '1.2.3',
        shortVersionWindows: '1.2.3.0',
      },
      iconPath: join('build', 'icon.ico'),
      platformOptions: {
        legalTrademarks: 'Word Keepers Chronicle',
        requestedExecutionLevel: 'requireAdministrator',
      },
    });

    expect(args).toEqual([
      join('release', 'win-unpacked', 'Word Keepers Chronicle.exe'),
      '--set-version-string',
      'FileDescription',
      "The Word Keeper's Chronicle",
      '--set-version-string',
      'ProductName',
      "The Word Keeper's Chronicle",
      '--set-version-string',
      'LegalCopyright',
      'Copyright 2026',
      '--set-file-version',
      '1.2.3',
      '--set-product-version',
      '1.2.3.0',
      '--set-version-string',
      'InternalName',
      'Word Keepers Chronicle',
      '--set-version-string',
      'OriginalFilename',
      '',
      '--set-requested-execution-level',
      'requireAdministrator',
      '--set-version-string',
      'CompanyName',
      'Word Keepers Studio',
      '--set-version-string',
      'LegalTrademarks',
      'Word Keepers Chronicle',
      '--set-icon',
      join('build', 'icon.ico'),
    ]);
  });

  it('omits optional rcedit arguments when Electron builder metadata is absent or asInvoker', () => {
    const args = buildWindowsMetadataRceditArgs({
      appOutDir: join('release', 'win-unpacked'),
      appInfo: {
        buildVersion: '2.0.0.0',
        copyright: 'Copyright 2026',
        getVersionInWeirdWindowsForm: () => '2.0.0.0',
        productFilename: 'Word Keepers Chronicle',
        productName: "The Word Keeper's Chronicle",
      },
      iconPath: null,
      platformOptions: {
        requestedExecutionLevel: 'asInvoker',
      },
    });

    expect(args).toContain('2.0.0.0');
    expect(args).not.toContain('--set-requested-execution-level');
    expect(args).not.toContain('CompanyName');
    expect(args).not.toContain('LegalTrademarks');
    expect(args).not.toContain('--set-icon');
  });

  it('treats null platform options as absent Electron builder metadata', () => {
    const args = buildWindowsMetadataRceditArgs({
      appOutDir: join('release', 'win-unpacked'),
      appInfo: {
        buildVersion: '2.0.0.0',
        copyright: 'Copyright 2026',
        getVersionInWeirdWindowsForm: () => '2.0.0.0',
        productFilename: 'Word Keepers Chronicle',
        productName: "The Word Keeper's Chronicle",
      },
      iconPath: null,
      platformOptions: null,
    });

    expect(args).not.toContain('--set-requested-execution-level');
    expect(args).not.toContain('LegalTrademarks');
  });

  it('selects the matching bundled rcedit executable for the current architecture', () => {
    const bundle = {
      x64: join('vendor', 'rcedit-x64.exe'),
      x86: join('vendor', 'rcedit-x86.exe'),
    };

    expect(getRceditPathForArch(bundle, 'ia32')).toBe(join('vendor', 'rcedit-x86.exe'));
    expect(getRceditPathForArch(bundle, 'x64')).toBe(join('vendor', 'rcedit-x64.exe'));
    expect(getRceditPathForArch(bundle, 'arm64')).toBe(join('vendor', 'rcedit-x64.exe'));
  });

  it('throws a clear error when the target executable is missing before rcedit runs', () => {
    withTempDir((directory) => {
      const rceditPath = join(directory, 'rcedit.exe');
      writeFileSync(rceditPath, '', 'utf-8');

      expect(() =>
        assertWindowsMetadataFilesExist({
          executablePath: join(directory, 'missing-app.exe'),
          iconPath: null,
          rceditPath,
        }),
      ).toThrow(/Packaged Windows executable not found:/);
    });
  });

  it('throws a clear error when an icon path is declared but missing', () => {
    withTempDir((directory) => {
      const executablePath = join(directory, 'app.exe');
      const rceditPath = join(directory, 'rcedit.exe');
      writeFileSync(executablePath, '', 'utf-8');
      writeFileSync(rceditPath, '', 'utf-8');

      expect(() =>
        assertWindowsMetadataFilesExist({
          executablePath,
          iconPath: join(directory, 'missing-icon.ico'),
          rceditPath,
        }),
      ).toThrow(/Windows icon not found:/);
    });
  });

  it('throws a clear error when the bundled rcedit executable is missing', () => {
    withTempDir((directory) => {
      const executablePath = join(directory, 'app.exe');
      writeFileSync(executablePath, '', 'utf-8');

      expect(() =>
        assertWindowsMetadataFilesExist({
          executablePath,
          iconPath: null,
          rceditPath: join(directory, 'missing-rcedit.exe'),
        }),
      ).toThrow(/Bundled rcedit executable not found:/);
    });
  });
});
