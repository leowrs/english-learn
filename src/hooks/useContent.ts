/**
 * React hooks for loading and validating game content from JSON files.
 * Content is fetched through a runtime-aware resolver and validated via Zod schemas.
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
import { FALLBACK_CHARACTERS, FALLBACK_CHAPTER } from '../data/fallbackContent';
import { characterSchema, chapterSchema } from '../data/schemas/storySchema';
import type { Character, ChapterData } from '../types/story';
import { z } from 'zod';
import { resolveContentUrl } from '../utils/runtime';

// --- Shared loading state ---

export interface ContentState<T> {
  readonly data: readonly T[];
  readonly loading: boolean;
  readonly error: string | null;
  readonly validationErrors: readonly ContentValidationError[];
}

function buildContentError(file: string, message: string): ContentValidationError {
  return {
    file,
    errors: [message],
  };
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function summarizeContentErrors(errors: readonly ContentValidationError[]): string | null {
  if (errors.length === 0) {
    return null;
  }

  const files = Array.from(new Set(errors.map((error) => error.file)));
  if (files.length === 1) {
    return `Content errors in ${files[0]}`;
  }
  if (files.length === 2) {
    return `Content errors in ${files[0]} and ${files[1]}`;
  }
  return `Content errors in ${files[0]}, ${files[1]}, and ${files.length - 2} more files`;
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
            error: summarizeContentErrors(result.errors),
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
  const response = await fetch(resolveContentUrl(path));
  if (!response.ok) {
    throw new Error(`Failed to fetch ${path}: ${response.status}`);
  }
  return response.text();
}

// --- Public hooks ---

export function useVocabulary(): ContentState<VocabularyEntry> {
  return useContentLoader(async () => {
    const files = Array.from({ length: 40 }, (_, i) =>
      `vocabulary/tem4-core-batch${i + 1}.json`,
    );

    const allItems: VocabularyEntry[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadVocabulary(json, file);
        } catch (error) {
          return {
            items: [] as readonly VocabularyEntry[],
            errors: [buildContentError(file, getErrorMessage(error, `Failed to fetch ${file}`))],
          };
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
      'grammar/questions.json',
      'grammar/advanced-grammar.json',
      'grammar/grammar-contextual.json',
      'grammar/grammar-contextual-02.json',
      'grammar/grammar-tricky-01.json',
      'grammar/grammar-advanced-02.json',
    ];

    const allItems: GrammarQuestion[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadGrammarQuestions(json, file);
        } catch (error) {
          return {
            items: [] as readonly GrammarQuestion[],
            errors: [buildContentError(file, getErrorMessage(error, `Failed to fetch ${file}`))],
          };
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
      'reading/passages.json',
      'reading/passages-advanced.json',
      'reading/passages-intermediate.json',
      'reading/passages-advanced-02.json',
    ];

    const allItems: ReadingPassage[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadReadingPassages(json, file);
        } catch (error) {
          return {
            items: [] as readonly ReadingPassage[],
            errors: [buildContentError(file, getErrorMessage(error, `Failed to fetch ${file}`))],
          };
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
      'reading/questions.json',
      'reading/questions-advanced.json',
      'reading/questions-intermediate.json',
      'reading/questions-advanced-02.json',
    ];

    const allItems: ReadingQuestion[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadReadingQuestions(json, file);
        } catch (error) {
          return {
            items: [] as readonly ReadingQuestion[],
            errors: [buildContentError(file, getErrorMessage(error, `Failed to fetch ${file}`))],
          };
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
      'cloze/cloze-grammar-01.json',
      'cloze/cloze-grammar-02.json',
      'cloze/cloze-grammar-03.json',
      'cloze/cloze-grammar-04.json',
      'cloze/cloze-tense-01.json',
      'cloze/cloze-connectors-01.json',
      'cloze/cloze-multi-blank-01.json',
      'cloze/cloze-vocab-01.json',
    ];

    const allItems: ClozeQuestion[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadClozeQuestions(json, file);
        } catch (error) {
          return {
            items: [] as readonly ClozeQuestion[],
            errors: [buildContentError(file, getErrorMessage(error, `Failed to fetch ${file}`))],
          };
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
      'writing/sentence-rewrite-01.json',
      'writing/sentence-rewrite-02.json',
      'writing/situational-compose-01.json',
      'writing/opinion-writing-01.json',
      'writing/translation-rewrite-01.json',
    ];

    const allItems: WritingPrompt[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadWritingPrompts(json, file);
        } catch (error) {
          return {
            items: [] as readonly WritingPrompt[],
            errors: [buildContentError(file, getErrorMessage(error, `Failed to fetch ${file}`))],
          };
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
  readonly validationErrors: readonly ContentValidationError[];
}

export function useStoryContent(): StoryContentState {
  const [state, setState] = useState<StoryContentState>({
    characters: [],
    chapters: [],
    loading: true,
    error: null,
    validationErrors: [],
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const chapterFiles = [
          'story/chapter-01.json',
          'story/chapter-02.json',
          'story/chapter-03.json',
          'story/chapter-04.json',
          'story/chapter-05.json',
          'story/chapter-06.json',
          'story/chapter-07.json',
          'story/chapter-08.json',
        ];

        const validationErrors: ContentValidationError[] = [];
        let characters: Character[] = [];
        const chapters: ChapterData[] = [];
        let charsJson: string | null = null;

        try {
          charsJson = await fetchJson('story/characters.json');
        } catch (error) {
          validationErrors.push(
            buildContentError(
              'story/characters.json',
              getErrorMessage(error, 'Failed to fetch story/characters.json'),
            ),
          );
        }

        if (charsJson !== null) {
          try {
            const charsData: unknown = JSON.parse(charsJson);
            const charsResult = z
              .object({ characters: z.array(characterSchema) })
              .safeParse(charsData);

            if (charsResult.success) {
              characters = charsResult.data.characters.map((character) => ({
                id: character.id,
                name: character.name,
                nameZh: character.nameZh,
                role: character.role,
                description: character.description,
                portraits: character.portraits,
              }));
            } else {
              validationErrors.push({
                file: 'story/characters.json',
                errors: charsResult.error.issues.map(
                  (issue) => `${issue.path.join('.') || 'characters'}: ${issue.message}`,
                ),
              });
            }
          } catch (error) {
            validationErrors.push(
              buildContentError(
                'story/characters.json',
                getErrorMessage(error, 'Failed to parse story/characters.json'),
              ),
            );
          }
        }

        if (characters.length === 0) {
          characters = FALLBACK_CHARACTERS.map((character) => ({
            ...character,
            portraits: { ...character.portraits },
          }));
        }

        for (const file of chapterFiles) {
          let json: string | null = null;

          try {
            json = await fetchJson(file);
          } catch (error) {
            validationErrors.push(
              buildContentError(file, getErrorMessage(error, `Failed to fetch ${file}`)),
            );
          }

          if (json === null) {
            continue;
          }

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
              validationErrors.push({
                file,
                errors: result.error.issues.map(
                  (issue) => `${issue.path.join('.') || 'chapters'}: ${issue.message}`,
                ),
              });
            }
          } catch (error) {
            validationErrors.push(
              buildContentError(file, getErrorMessage(error, `Failed to parse ${file}`)),
            );
          }
        }

        if (chapters.length === 0) {
          chapters.push({
            ...FALLBACK_CHAPTER,
            requiredSkills: { ...FALLBACK_CHAPTER.requiredSkills },
            characters: [...FALLBACK_CHAPTER.characters],
            nodes: FALLBACK_CHAPTER.nodes.map((node) => ({
              ...node,
              choices: node.choices ? [...node.choices] : undefined,
              triggerChallenge: node.triggerChallenge
                ? { ...node.triggerChallenge }
                : undefined,
              skillGate: node.skillGate ? { ...node.skillGate } : undefined,
            })),
          });
        }

        if (!cancelled) {
          setState({
            characters,
            chapters,
            loading: false,
            error: summarizeContentErrors(validationErrors),
            validationErrors,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            characters: [],
            chapters: [],
            loading: false,
            error: err instanceof Error ? err.message : 'Failed to load story',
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

// --- Listening content ---

export function useListeningQuestions(): ContentState<ListeningQuestion> {
  return useContentLoader(async () => {
    const files = [
      'listening/listening-01.json',
      'listening/listening-02.json',
      'listening/listening-03.json',
      'listening/listening-04.json',
      'listening/listening-05.json',
      'listening/listening-06.json',
    ];

    const allItems: ListeningQuestion[] = [];
    const allErrors: ContentValidationError[] = [];

    const results = await Promise.allSettled(
      files.map(async (file) => {
        try {
          const json = await fetchJson(file);
          return loadListeningQuestions(json, file);
        } catch (error) {
          return {
            items: [] as readonly ListeningQuestion[],
            errors: [buildContentError(file, getErrorMessage(error, `Failed to fetch ${file}`))],
          };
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
