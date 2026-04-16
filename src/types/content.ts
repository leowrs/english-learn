/** Content types for vocabulary, grammar, reading materials */

/** Source of content item */
export type ContentSource = 'internet' | 'ai-generated' | 'manual';

/** Grammar question categories matching TEM-4 difficulty areas */
export type GrammarCategory =
  | 'subjunctive'
  | 'non-finite'
  | 'clause'
  | 'tense'
  | 'article'
  | 'preposition'
  | 'agreement';

/** Reading passage genre */
export type ReadingGenre = 'argumentative' | 'narrative' | 'expository' | 'comparative';

/** Reading question type */
export type ReadingQuestionType = 'main-idea' | 'detail' | 'inference' | 'vocabulary';

/** Part of speech */
export type PartOfSpeech =
  | 'noun' | 'verb' | 'adjective' | 'adverb'
  | 'preposition' | 'conjunction' | 'pronoun'
  | 'determiner' | 'interjection' | 'phrase';

/** Metadata tracking content provenance */
export interface ContentMetadata {
  readonly source: ContentSource;
  readonly sourceUrl?: string;
  readonly scrapedAt?: string;
  readonly reviewedBy?: string;
  readonly reviewedAt?: string;
  readonly tags: readonly string[];
}

/** Vocabulary entry */
export interface VocabularyEntry {
  readonly id: string;
  readonly word: string;
  readonly phonetic: string;
  readonly partOfSpeech: PartOfSpeech;
  readonly definitionEn: string;
  readonly definitionZh: string;
  readonly examples: readonly string[];
  readonly collocations: readonly string[];
  readonly difficulty: 1 | 2 | 3 | 4 | 5;
  readonly tags: readonly string[];
  readonly source: ContentSource;
  readonly sourceUrl?: string;
  readonly chapterIds: readonly string[];
}

/** Grammar multiple-choice question */
export interface GrammarQuestion {
  readonly id: string;
  readonly category: GrammarCategory;
  readonly stem: string;
  readonly options: readonly [string, string, string, string];
  readonly correctIndex: 0 | 1 | 2 | 3;
  readonly explanationEn: string;
  readonly explanationZh: string;
  readonly difficulty: 1 | 2 | 3 | 4 | 5;
  readonly relatedRule: string;
  readonly source: ContentSource;
  readonly tags: readonly string[];
}

/** Reading passage */
export interface ReadingPassage {
  readonly id: string;
  readonly title: string;
  readonly content: string;
  readonly difficulty: 1 | 2 | 3 | 4 | 5;
  readonly genre: ReadingGenre;
  readonly wordCount: number;
  readonly fleschKincaid?: number;
  readonly source: ContentSource;
  readonly sourceUrl?: string;
}

/** Reading comprehension question */
export interface ReadingQuestion {
  readonly id: string;
  readonly passageId: string;
  readonly stem: string;
  readonly options: readonly [string, string, string, string];
  readonly correctIndex: 0 | 1 | 2 | 3;
  readonly explanationEn: string;
  readonly explanationZh: string;
  readonly questionType: ReadingQuestionType;
}

/** Cloze blank definition */
export interface ClozeBlank {
  readonly index: number;
  readonly answer: string;
  readonly distractors: readonly [string, string, string];
}

/** Cloze (fill-in-the-blank) question */
export interface ClozeQuestion {
  readonly id: string;
  readonly sentence: string;
  readonly blanks: readonly ClozeBlank[];
  readonly explanation: string;
  readonly difficulty: 1 | 2 | 3 | 4 | 5;
  readonly tags: readonly string[];
}

/** Vocabulary quiz question — derived from VocabularyEntry at runtime */
export interface VocabQuestion {
  readonly id: string;
  readonly word: string;
  readonly correctDefinition: string;
  readonly distractors: readonly [string, string, string];
  readonly difficulty: 1 | 2 | 3 | 4 | 5;
  /** 'word-to-def' = show word, pick definition; 'def-to-word' = show definition, pick word */
  readonly mode: 'word-to-def' | 'def-to-word';
}

/** Writing prompt types */
export type WritingPromptType = 'rewrite' | 'compose';

/** Writing exercise prompt */
export interface WritingPrompt {
  readonly id: string;
  readonly type: WritingPromptType;
  readonly prompt: string;
  readonly referenceAnswer: string;
  readonly keywords: readonly string[];
  readonly hints: readonly string[];
  readonly difficulty: 1 | 2 | 3 | 4 | 5;
  readonly tags: readonly string[];
}
