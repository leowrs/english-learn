import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import packageJson from '../../package.json';
import { isCliEntrypoint, runContentValidation } from '../../tools/validate-content.ts';

function runTsxScript(code: string): ReturnType<typeof spawnSync> {
  const directory = mkdtempSync(join(tmpdir(), 'wkc-validate-content-'));
  const scriptPath = join(directory, 'script.mts');
  try {
    writeFileSync(scriptPath, code, 'utf-8');
    return spawnSync('tsx', [scriptPath], {
      cwd: resolve('.'),
      encoding: 'utf-8',
      maxBuffer: 1024 * 1024 * 10,
      shell: process.platform === 'win32',
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function outputText(output: string | Buffer): string {
  return typeof output === 'string' ? output : output.toString('utf-8');
}

describe('validate-content tool', () => {
  it('can be imported without running content validation or exiting the process', () => {
    const scriptUrl = pathToFileURL(resolve('tools/validate-content.ts')).href;
    const result = runTsxScript(`
      const mod = await import(${JSON.stringify(scriptUrl)});
      console.log(JSON.stringify({
        hasRunContentValidation: typeof mod.runContentValidation === 'function',
        hasIsCliEntrypoint: typeof mod.isCliEntrypoint === 'function',
      }));
    `);

    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
    expect(outputText(result.stdout).trim()).toBe(JSON.stringify({
      hasRunContentValidation: true,
      hasIsCliEntrypoint: true,
    }));
  }, 20_000);

  it('runs validation programmatically without calling process.exit', () => {
    const messages: string[] = [];
    const validation = runContentValidation({ log: (message) => messages.push(message) });

    expect({
      exitCode: validation.exitCode,
      errors: validation.errors.length,
      warnings: validation.warnings.length,
      firstMessage: messages[0],
      lastMessage: messages[messages.length - 1],
    }).toMatchObject({
      exitCode: 0,
      errors: 0,
      firstMessage: '\n=== Content Validation ===\n',
      lastMessage: 'All content validated successfully!\n',
    });
  });

  it('does not leak logger or validation state across programmatic runs', () => {
    const firstMessages: string[] = [];
    const secondMessages: string[] = [];

    const firstValidation = runContentValidation({ log: (message) => firstMessages.push(message) });
    const secondValidation = runContentValidation({ log: (message) => secondMessages.push(message) });

    expect(firstValidation).toMatchObject({ exitCode: 0, errors: [], warnings: [] });
    expect(secondValidation).toMatchObject({ exitCode: 0, errors: [], warnings: [] });
    expect(firstMessages).toEqual(secondMessages);
    expect(firstMessages).not.toBe(secondMessages);
  });

  it('keeps validation run state local to runContentValidation', () => {
    const source = readFileSync(resolve('tools/validate-content.ts'), 'utf-8');

    expect(source).not.toMatch(/\blet\s+(errors|warnings|log)\b/);
  });

  it('recognizes the CLI entrypoint on Windows paths', () => {
    expect(isCliEntrypoint(
      'file:///E:/project/english_learn/tools/validate-content.ts',
      'E:\\project\\english_learn\\tools\\validate-content.ts',
    )).toBe(true);
    expect(isCliEntrypoint('file:///E:/project/english_learn/tools/validate-content.ts')).toBe(false);
  });

  it('uses the pinned local tsx dependency for content validation scripts', () => {
    expect(packageJson.devDependencies).toHaveProperty('tsx');
    expect(packageJson.scripts.validate).toBe('tsx tools/validate-content.ts');
  });
});
