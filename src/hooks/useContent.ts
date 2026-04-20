/**
 * React hooks for loading and validating game content from JSON files.
 * Content is fetched from /content/ directory and validated via Zod schemas.
 */

import { useState, useEffect, useRef } from 'react';
import {
  loadVocabulary,
  loadGrammarQuestions,
  loadReadingPassages,
  loadReadingQuestions,
  loadClozeQuestions,
  loadWritingPrompts,
  loadListeningQuestions,
  type VocabularyEntry,
  type GrammarQuestion,
  type ReadingPassage,
  type ReadingQuestion,
  type ClozeQuestion,
  type WritingPrompt,
  type ListeningQuestion,
  type ContentValidationError,
} from '../data/contentLoader';
import { characterSchema, chapterSchema } from '../data/schemas/storySchema';
import type { Character, ChapterData } from '../types/story';
import { z } from 'zod';

// --- Shared loading state ---

export interface ContentState<T> {
  readonly data: readonly T[];
  readonly loading: boolean;
  readonly error: string | null;
  readonly validationErrors: readonly ContentValidationError[];
}

// --- Generic fetch + validate hook ---

function useContentLoader<T>(
  fetcher: () => Promise<{ items: readonly T[]; errors: readonly ContentValidationError[] }>,
): ContentState<T> {
  const [state, setState] = useState<ContentState<T>>({
    data: [],
    loading: true,
    error: null,
    validationErrors: [],
  });
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await fetcherRef.current();
        if (!cancelled) {
          setState({
            data: result.items,
            loading: false,
            error: null,
            validationErrors: result.errors,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            data: [],
            loading: false,
            error: err instanceof Error ? err.message : 'Failed to load content',
            validationErrors: [],
          });
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  return state;
}

// --- Fetch helper ---

async function fetchJson(path: string): Promise<string> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${path}: ${response.status}`);
  }
  return response.text();
}

// --- Public hooks ---

export function useVocabulary(): ContentState<VocabularyEntry> {
  return useContentLoader(async () => {
    const files = Array.from({ length: 40 }, (_, i) =>
      `/content/vocabulary/tem4-core-batch${i + 1}.json`,
    );

    const allItems: VocabularyEntry[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadVocabulary(json, file);
        } catch {
          return { items: [] as readonly VocabularyEntry[], errors: [] as readonly ContentValidationError[] };
        }
      }),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allItems.push(...result.value.items);
        allErrors.push(...result.value.errors);
      }
    }

    return { items: allItems, errors: allErrors };
  });
}

export function useGrammarQuestions(): ContentState<GrammarQuestion> {
  return useContentLoader(async () => {
    const files = [
      '/content/grammar/questions.json',
      '/content/grammar/advanced-grammar.json',
      '/content/grammar/grammar-contextual.json',
      '/content/grammar/grammar-contextual-02.json',
      '/content/grammar/grammar-tricky-01.json',
      '/content/grammar/grammar-advanced-02.json',
    ];

    const allItems: GrammarQuestion[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadGrammarQuestions(json, file);
        } catch {
          return { items: [] as readonly GrammarQuestion[], errors: [] as readonly ContentValidationError[] };
        }
      }),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allItems.push(...result.value.items);
        allErrors.push(...result.value.errors);
      }
    }

    return { items: allItems, errors: allErrors };
  });
}

export function useReadingPassages(): ContentState<ReadingPassage> {
  return useContentLoader(async () => {
    const files = [
      '/content/reading/passages.json',
      '/content/reading/passages-advanced.json',
      '/content/reading/passages-intermediate.json',
      '/content/reading/passages-advanced-02.json',
    ];

    const allItems: ReadingPassage[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadReadingPassages(json, file);
        } catch {
          return { items: [] as readonly ReadingPassage[], errors: [] as readonly ContentValidationError[] };
        }
      }),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allItems.push(...result.value.items);
        allErrors.push(...result.value.errors);
      }
    }

    return { items: allItems, errors: allErrors };
  });
}

export function useReadingQuestions(): ContentState<ReadingQuestion> {
  return useContentLoader(async () => {
    const files = [
      '/content/reading/questions.json',
      '/content/reading/questions-advanced.json',
      '/content/reading/questions-intermediate.json',
      '/content/reading/questions-advanced-02.json',
    ];

    const allItems: ReadingQuestion[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadReadingQuestions(json, file);
        } catch {
          return { items: [] as readonly ReadingQuestion[], errors: [] as readonly ContentValidationError[] };
        }
      }),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allItems.push(...result.value.items);
        allErrors.push(...result.value.errors);
      }
    }

    return { items: allItems, errors: allErrors };
  });
}

export function useClozeQuestions(): ContentState<ClozeQuestion> {
  return useContentLoader(async () => {
    const files = [
      '/content/cloze/cloze-grammar-01.json',
      '/content/cloze/cloze-grammar-02.json',
      '/content/cloze/cloze-grammar-03.json',
      '/content/cloze/cloze-grammar-04.json',
      '/content/cloze/cloze-tense-01.json',
      '/content/cloze/cloze-connectors-01.json',
      '/content/cloze/cloze-multi-blank-01.json',
      '/content/cloze/cloze-vocab-01.json',
    ];

    const allItems: ClozeQuestion[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadClozeQuestions(json, file);
        } catch {
          return { items: [] as readonly ClozeQuestion[], errors: [] as readonly ContentValidationError[] };
        }
      }),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allItems.push(...result.value.items);
        allErrors.push(...result.value.errors);
      }
    }

    return { items: allItems, errors: allErrors };
  });
}

export function useWritingPrompts(): ContentState<WritingPrompt> {
  return useContentLoader(async () => {
    const files = [
      '/content/writing/sentence-rewrite-01.json',
      '/content/writing/sentence-rewrite-02.json',
      '/content/writing/situational-compose-01.json',
      '/content/writing/opinion-writing-01.json',
      '/content/writing/translation-rewrite-01.json',
    ];

    const allItems: WritingPrompt[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadWritingPrompts(json, file);
        } catch {
          return { items: [] as readonly WritingPrompt[], errors: [] as readonly ContentValidationError[] };
        }
      }),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allItems.push(...result.value.items);
        allErrors.push(...result.value.errors);
      }
    }

    return { items: allItems, errors: allErrors };
  });
}

// --- Story content ---

export interface StoryContentState {
  readonly characters: readonly Character[];
  readonly chapters: readonly ChapterData[];
  readonly loading: boolean;
  readonly error: string | null;
}

export function useStoryContent(): StoryContentState {
  const [state, setState] = useState<StoryContentState>({
    characters: [],
    chapters: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const chapterFiles = [
          '/content/story/chapter-01.json',
          '/content/story/chapter-02.json',
          '/content/story/chapter-03.json',
          '/content/story/chapter-04.json',
          '/content/story/chapter-05.json',
          '/content/story/chapter-06.json',
          '/content/story/chapter-07.json',
          '/content/story/chapter-08.json',
        ];

        const [charsJson, ...chapterJsons] = await Promise.all([
          fetchJson('/content/story/characters.json'),
          ...chapterFiles.map((f) => fetchJson(f).catch(() => null)),
        ]);

        const charsData: unknown = JSON.parse(charsJson);
        const charsResult = z
          .object({ characters: z.array(characterSchema) })
          .safeParse(charsData);

        const chapters: ChapterData[] = [];
        let hasError = false;

        for (const json of chapterJsons) {
          if (!json) continue;
          try {
            const data: unknown = JSON.parse(json);
            const result = z
              .object({ chapters: z.array(chapterSchema) })
              .safeParse(data);
            if (result.success) {
              chapters.push(
                ...result.data.chapters.map((ch) => ({
                  id: ch.id,
                  number: ch.number,
                  title: ch.title,
                  titleZh: ch.titleZh,
                  requiredSkills: ch.requiredSkills,
                  nodes: ch.nodes,
                  characters: ch.characters,
                })),
              );
            } else {
              hasError = true;
            }
          } catch {
            hasError = true;
          }
        }

        if (!cancelled) {
          const characters: Character[] = charsResult.success
            ? charsResult.data.characters.map((c) => ({
                id: c.id,
                name: c.name,
                nameZh: c.nameZh,
                role: c.role,
                description: c.description,
                portraits: c.portraits,
              }))
            : [];

          setState({
            characters,
            chapters,
            loading: false,
            error: !charsResult.success || hasError
              ? 'Some story content failed validation'
              : null,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            characters: [],
            chapters: [],
            loading: false,
            error: err instanceof Error ? err.message : 'Failed to load story',
          });
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  return state;
}

// --- Listening content ---

export function useListeningQuestions(): ContentState<ListeningQuestion> {
  return useContentLoader(async () => {
    const files = [
      '/content/listening/listening-01.json',
      '/content/listening/listening-02.json',
      '/content/listening/listening-03.json',
      '/content/listening/listening-04.json',
      '/content/listening/listening-05.json',
      '/content/listening/listening-06.json',
    ];

    const allItems: ListeningQuestion[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadListeningQuestions(json, file);
        } catch {
          return { items: [] as readonly ListeningQuestion[], errors: [] as readonly ContentValidationError[] };
        }
      }),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allItems.push(...result.value.items);
        allErrors.push(...result.value.errors);
      }
    }

    return { items: allItems, errors: allErrors };
  });
}
