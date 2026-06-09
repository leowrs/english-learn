import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const e2eRoot = join(__dirname, '../../e2e');

function listE2eSourceFiles(directory: string): readonly string[] {
  return readdirSync(directory)
    .flatMap((entry) => {
      const path = join(directory, entry);
      if (statSync(path).isDirectory()) {
        return [...listE2eSourceFiles(path)];
      }

      return /\.(?:spec|test|helper)?\.ts$|\.ts$/.test(entry) ? [path] : [];
    })
    .sort();
}

describe('E2E test stability', () => {
  it('uses condition-based waits instead of fixed sleeps', () => {
    const fixedSleepUsages = listE2eSourceFiles(e2eRoot)
      .flatMap((path) => {
        const source = readFileSync(path, 'utf-8');
        return source
          .split(/\r?\n/)
          .map((line, index) => ({
            line,
            location: `${relative(e2eRoot, path).replace(/\\/g, '/')}:${index + 1}`,
          }))
          .filter(({ line }) => line.includes('waitForTimeout'));
      })
      .map(({ location, line }) => `${location} ${line.trim()}`);

    expect(fixedSleepUsages).toEqual([]);
  });
});
