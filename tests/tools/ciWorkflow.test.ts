import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import packageJson from '../../package.json';

const ciWorkflow = readFileSync(resolve('.github/workflows/ci.yml'), 'utf-8');

describe('CI workflow', () => {
  it('uses installed package binaries instead of npx for reproducible CI commands', () => {
    expect(ciWorkflow).not.toMatch(/\bnpx\s+/);
  });

  it('installs Playwright Chromium through the local Playwright package', () => {
    expect(ciWorkflow).toContain('npm exec -- playwright install --with-deps chromium');
  });

  it('runs dependency audit before tests and E2E', () => {
    expect(packageJson.scripts.audit).toBe('npm audit --audit-level=moderate');
    expect(ciWorkflow).toContain('name: Audit dependencies');
    expect(ciWorkflow).toContain('run: npm run audit');
    expect(ciWorkflow.indexOf('run: npm ci')).toBeLessThan(ciWorkflow.indexOf('run: npm run audit'));
    expect(ciWorkflow.indexOf('run: npm run audit')).toBeLessThan(ciWorkflow.indexOf('run: npm test'));
    expect(ciWorkflow.indexOf('run: npm run audit')).toBeLessThan(ciWorkflow.indexOf('run: npm run e2e'));
  });
});
