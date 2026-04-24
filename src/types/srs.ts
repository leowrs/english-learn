/** Spaced Repetition System (SM-2) types */

/** SM-2 grade scale: 0 = complete blackout, 5 = perfect response */
export type ReviewGrade = 0 | 1 | 2 | 3 | 4 | 5;

/** Lightweight vocabulary shape used when creating new SRS cards */
export interface SrsSeedEntry {
  readonly id: string;
  readonly word: string;
  readonly phonetic: string;
  readonly partOfSpeech: string;
  readonly definitionZh: string;
  readonly examples: readonly string[];
  readonly difficulty: number;
}

/** Where a card was first introduced to the learner */
export interface SrsCardSourceContext {
  readonly type: 'story';
  readonly chapterId?: string;
  readonly challengeId?: string;
  readonly label?: string;
  readonly sentence?: string;
}

/** SRS card state tracked per vocabulary item */
export interface SrsCard {
  readonly id: string;
  readonly vocabularyId: string;
  readonly easeFactor: number;
  readonly interval: number;
  readonly repetitions: number;
  readonly nextReviewDate: string;
  readonly lastReviewDate: string | null;
  readonly lastGrade?: ReviewGrade | null;
  readonly isLeech: boolean;
  readonly leechCount: number;
  /** Display fields populated when card is loaded into review queue */
  readonly word?: string;
  readonly definitionZh?: string;
  readonly phonetic?: string;
  readonly partOfSpeech?: string;
  readonly examples?: readonly string[];
  readonly sourceContext?: SrsCardSourceContext;
}

/** Result of a single review */
export interface ReviewResult {
  readonly cardId: string;
  readonly grade: ReviewGrade;
  readonly reviewedAt: string;
  readonly responseTimeMs: number;
}

/** Active review session state */
export interface ReviewSession {
  readonly cards: readonly SrsCard[];
  readonly currentIndex: number;
  readonly results: readonly ReviewResult[];
  readonly startedAt: string;
}

/** Daily SRS statistics */
export interface SrsStats {
  readonly totalCards: number;
  readonly dueToday: number;
  readonly newToday: number;
  readonly reviewedToday: number;
  readonly correctRate: number;
}

/** SM-2 calculation input (subset of SrsCard) */
export interface SrsCardState {
  readonly easeFactor: number;
  readonly interval: number;
  readonly repetitions: number;
}

/** SM-2 calculation output */
export interface Sm2Result {
  readonly easeFactor: number;
  readonly interval: number;
  readonly repetitions: number;
  readonly nextReviewDate: string;
}
