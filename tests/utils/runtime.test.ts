import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  normalizeRelativePath,
  resolveContentUrl,
  type ElectronRuntimeApi,
} from '../../src/utils/runtime';

afterEach(() => {
  delete window.electronAPI;
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.restoreAllMocks();
});

describe('normalizeRelativePath', () => {
  it('normalizes content paths across slash styles', () => {
    expect(normalizeRelativePath('./grammar\\questions.json')).toBe('grammar/questions.json');
    expect(normalizeRelativePath('///story//chapter-01.json')).toBe('story/chapter-01.json');
  });

  it('rejects empty paths and literal traversal segments', () => {
    expect(() => normalizeRelativePath('')).toThrow(/Invalid content path/);
    expect(() => normalizeRelativePath('../grammar/questions.json')).toThrow(/Invalid content path/);
    expect(() => normalizeRelativePath('grammar/../questions.json')).toThrow(/Invalid content path/);
  });

  it('rejects encoded traversal segments', () => {
    expect(() => normalizeRelativePath('%2e%2e/grammar/questions.json')).toThrow(/Invalid content path/);
    expect(() => normalizeRelativePath('grammar/%2e%2e/questions.json')).toThrow(/Invalid content path/);
    expect(() => normalizeRelativePath('grammar/%2e/questions.json')).toThrow(/Invalid content path/);
    expect(() => normalizeRelativePath('grammar%2fquestions.json')).toThrow(/Invalid content path/);
    expect(() => normalizeRelativePath('grammar%5cquestions.json')).toThrow(/Invalid content path/);
    expect(() => normalizeRelativePath('grammar/%')).toThrow(/Invalid content path/);
  });
});

describe('resolveContentUrl', () => {
  it('uses normalized content paths for browser runtime URLs', () => {
    expect(resolveContentUrl('./grammar\\questions.json')).toBe('./content/grammar/questions.json');
  });

  it('passes normalized content paths to the Electron bridge', () => {
    const resolveContentUrlBridge = vi.fn((relativePath: string) => `content://${relativePath}`);
    window.electronAPI = {
      platform: 'win32',
      isPackaged: true,
      resolveContentUrl: resolveContentUrlBridge,
    };

    expect(resolveContentUrl('./grammar\\questions.json')).toBe('content://grammar/questions.json');
    expect(resolveContentUrlBridge).toHaveBeenCalledWith('grammar/questions.json');

    expect(() => resolveContentUrl('grammar/%2e%2e/questions.json')).toThrow(/Invalid content path/);
    expect(resolveContentUrlBridge).toHaveBeenCalledTimes(1);
  });
});

describe('electron preload content URL bridge', () => {
  async function loadPreloadApi(): Promise<ElectronRuntimeApi> {
    const exposeInMainWorld = vi.fn();
    vi.doMock('electron', () => ({
      contextBridge: {
        exposeInMainWorld,
      },
    }));
    vi.stubEnv('WKC_FORCE_PACKAGED', '1');

    await import('../../electron/preload');

    const exposedApi = exposeInMainWorld.mock.calls.find(
      ([key]) => key === 'electronAPI',
    )?.[1] as ElectronRuntimeApi | undefined;

    if (exposedApi === undefined) {
      throw new Error('Expected preload to expose electronAPI');
    }

    return exposedApi;
  }

  it('encodes safe packaged content URLs', async () => {
    const api = await loadPreloadApi();

    expect(api.isPackaged).toBe(true);
    expect(api.resolveContentUrl('./grammar\\questions.json')).toBe(
      'content://grammar/questions.json',
    );
  });

  it('rejects encoded traversal before creating packaged content URLs', async () => {
    const api = await loadPreloadApi();

    expect(() => api.resolveContentUrl('grammar/%2e%2e/questions.json')).toThrow(
      /Invalid content path/,
    );
    expect(() => api.resolveContentUrl('grammar%2fquestions.json')).toThrow(
      /Invalid content path/,
    );
    expect(() => api.resolveContentUrl('grammar/%')).toThrow(/Invalid content path/);
  });
});
