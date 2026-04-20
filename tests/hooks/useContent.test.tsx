import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';
import {
  useGrammarQuestions,
  useReadingPassages,
  useReadingQuestions,
  useClozeQuestions,
  useWritingPrompts,
  useListeningQuestions,
} from '@/hooks/useContent';

const repoRoot = resolve(__dirname, '../..');

type MockFetchResponse = {
  readonly ok: boolean;
  readonly status: number;
  text: () => Promise<string>;
};

function countArrayFiles(directory: string): number {
  return readdirSync(resolve(repoRoot, directory))
    .filter((file) => file.endsWith('.json') && file !== 'schema.json')
    .reduce((total, file) => {
      const raw = readFileSync(resolve(repoRoot, directory, file), 'utf-8');
      const data = JSON.parse(raw) as unknown[];
      return total + data.length;
    }, 0);
}

function countReadingFiles(prefix: 'passages' | 'questions'): number {
  return readdirSync(resolve(repoRoot, 'content/reading'))
    .filter(
      (file) =>
        file.endsWith('.json') &&
        file !== 'schema.json' &&
        file.startsWith(prefix),
    )
    .reduce((total, file) => {
      const raw = readFileSync(resolve(repoRoot, 'content/reading', file), 'utf-8');
      const data = JSON.parse(raw) as unknown[];
      return total + data.length;
    }, 0);
}

function countListeningFiles(): number {
  return readdirSync(resolve(repoRoot, 'content/listening'))
    .filter((file) => file.endsWith('.json') && file !== 'schema.json')
    .reduce((total, file) => {
      const raw = readFileSync(resolve(repoRoot, 'content/listening', file), 'utf-8');
      const data = JSON.parse(raw) as { readonly questions: readonly unknown[] };
      return total + data.questions.length;
    }, 0);
}

function createFetchResponse(contentPath: string): MockFetchResponse {
  const normalizedPath = contentPath.startsWith('/')
    ? contentPath.slice(1)
    : contentPath;
  const filePath = resolve(repoRoot, normalizedPath);

  try {
    const raw = readFileSync(filePath, 'utf-8');
    return {
      ok: true,
      status: 200,
      text: async () => raw,
    };
  } catch {
    return {
      ok: false,
      status: 404,
      text: async () => '',
    };
  }
}

describe('useContent hooks load all on-disk content', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL) => {
      const path = typeof input === 'string' ? input : input.toString();
      return createFetchResponse(path);
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('loads every grammar question file referenced on disk', async () => {
    const { result } = renderHook(() => useGrammarQuestions());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.validationErrors).toHaveLength(0);
    expect(result.current.data).toHaveLength(countArrayFiles('content/grammar'));
  });

  it('loads every reading passage and question file referenced on disk', async () => {
    const passages = renderHook(() => useReadingPassages());
    const questions = renderHook(() => useReadingQuestions());

    await waitFor(() => expect(passages.result.current.loading).toBe(false));
    await waitFor(() => expect(questions.result.current.loading).toBe(false));

    expect(passages.result.current.error).toBeNull();
    expect(questions.result.current.error).toBeNull();
    expect(passages.result.current.validationErrors).toHaveLength(0);
    expect(questions.result.current.validationErrors).toHaveLength(0);
    expect(passages.result.current.data).toHaveLength(countReadingFiles('passages'));
    expect(questions.result.current.data).toHaveLength(countReadingFiles('questions'));
  });

  it('loads every cloze question file referenced on disk', async () => {
    const { result } = renderHook(() => useClozeQuestions());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.validationErrors).toHaveLength(0);
    expect(result.current.data).toHaveLength(countArrayFiles('content/cloze'));
  });

  it('loads every writing prompt file referenced on disk', async () => {
    const { result } = renderHook(() => useWritingPrompts());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.validationErrors).toHaveLength(0);
    expect(result.current.data).toHaveLength(countArrayFiles('content/writing'));
  });

  it('loads every listening question file referenced on disk', async () => {
    const { result } = renderHook(() => useListeningQuestions());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.validationErrors).toHaveLength(0);
    expect(result.current.data).toHaveLength(countListeningFiles());
  });
});
