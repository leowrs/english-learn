import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const projectRoot = join(__dirname, '../..');
const testSourceRoots = [
  join(projectRoot, 'tests'),
  join(projectRoot, 'e2e'),
] as const;
const thisFile = resolve(__filename);

const UNSAFE_TYPE_ESCAPE_PATTERNS: readonly RegExp[] = [
  /\bas\s+unknown\s+as\b/,
  /\bas\s+any\b/,
  /@ts-ignore\b/,
  /@ts-expect-error\b/,
  /@ts-nocheck\b/,
  /eslint-disable(?:-next-line|-line)?\b.*@typescript-eslint\/no-explicit-any/,
];

function listTypeScriptSourceFiles(directory: string): readonly string[] {
  return readdirSync(directory)
    .flatMap((entry) => {
      const path = join(directory, entry);
      if (resolve(path) === thisFile) {
        return [];
      }

      if (statSync(path).isDirectory()) {
        return [...listTypeScriptSourceFiles(path)];
      }

      return /\.tsx?$/.test(entry) ? [path] : [];
    })
    .sort();
}

describe('test type hygiene', () => {
  it('keeps tests free of unsafe TypeScript escape hatches', () => {
    const unsafeUsages = testSourceRoots
      .flatMap((root) => [...listTypeScriptSourceFiles(root)])
      .flatMap((path) => {
        const source = readFileSync(path, 'utf-8');
        return source
          .split(/\r?\n/)
          .map((line, index) => ({
            line,
            location: `${relative(projectRoot, path).replace(/\\/g, '/')}:${index + 1}`,
          }))
          .filter(({ line }) => UNSAFE_TYPE_ESCAPE_PATTERNS.some((pattern) => pattern.test(line)));
      })
      .map(({ location, line }) => `${location} ${line.trim()}`);

    expect(unsafeUsages).toEqual([]);
  });
});
