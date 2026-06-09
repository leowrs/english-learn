import { describe, expect, it } from 'vitest';
import packageJson from '../../package.json';

function getScriptBinaries(commands: readonly string[]): Set<string> {
  const scriptBinaries = new Set<string>();

  for (const command of commands) {
    const quotedSubcommands = [...command.matchAll(/"([^"]+)"/g)]
      .map((match) => match[1])
      .filter((subcommand): subcommand is string => subcommand !== undefined);

    for (const binary of getScriptBinaries(quotedSubcommands)) {
      scriptBinaries.add(binary);
    }

    for (const token of command.matchAll(/(?:^|&&\s+|\|\|\s+)([a-z][\w:-]*)\b/g)) {
      const binary = token[1];
      if (binary && binary !== 'node' && binary !== 'npm') {
        scriptBinaries.add(binary);
      }
    }
  }

  return scriptBinaries;
}

describe('package scripts', () => {
  it('use local package binaries instead of npx for reproducible script execution', () => {
    const scriptsWithNpx = Object.entries(packageJson.scripts)
      .filter(([, command]) => /\bnpx\s+/.test(command))
      .map(([name]) => name);

    expect(scriptsWithNpx).toEqual([]);
  });

  it('runs the E2E server preflight before every Playwright workflow', () => {
    expect(packageJson.scripts.e2e).toContain('node tools/e2e-server-preflight.mjs && playwright test');
    expect(packageJson.scripts['e2e:ui']).toContain(
      'node tools/e2e-server-preflight.mjs && playwright test --ui',
    );
  });

  it('pins local command-line tools used by package scripts', () => {
    const binaryPackages: Record<string, string> = {
      concurrently: 'concurrently',
      electron: 'electron',
      'electron-builder': 'electron-builder',
      playwright: '@playwright/test',
      tsc: 'typescript',
      tsx: 'tsx',
      vite: 'vite',
      vitest: 'vitest',
      'wait-on': 'wait-on',
    };
    const packageNames = new Set([
      ...Object.keys(packageJson.dependencies),
      ...Object.keys(packageJson.devDependencies),
    ]);
    const scriptBinaries = getScriptBinaries(Object.values(packageJson.scripts));

    const missingPackages = [...scriptBinaries]
      .map((binary) => binaryPackages[binary])
      .filter((packageName): packageName is string => packageName !== undefined)
      .filter((packageName) => !packageNames.has(packageName));
    const unmappedBinaries = [...scriptBinaries].filter((binary) => binaryPackages[binary] === undefined);

    expect(unmappedBinaries).toEqual([]);
    expect(missingPackages).toEqual([]);
  });

  it('detects local binaries inside quoted concurrently subcommands', () => {
    expect(getScriptBinaries(['concurrently "vite" "wait-on http://localhost:5173 && electron ."'])).toEqual(
      new Set(['concurrently', 'vite', 'wait-on', 'electron']),
    );
  });
});
