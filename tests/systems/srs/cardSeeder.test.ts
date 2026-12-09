import { describe, it, expect, beforeEach } from 'vitest';
import { createSrsCardsFromVocabulary, seedNewCards } from '../../../src/systems/srs/cardSeeder';
import { getLocalDateKey } from '../../../src/utils/localDate';

const MOCK_VOCAB = [
  {
    id: 'v-001',
    word: 'abandon',
    phonetic: '/əˈbændən/',
    partOfSpeech: 'verb',
    definitionZh: '放弃',
    examples: ['He abandoned the project.'],
    difficulty: 1,
  },
  {
    id: 'v-002',
    word: 'benevolent',
    phonetic: '/bɪˈnevələnt/',
    partOfSpeech: 'adjective',
    definitionZh: '仁慈的',
    examples: ['A benevolent leader.'],
    difficulty: 3,
  },
  {
    id: 'v-003',
    word: 'cascade',
    phonetic: '/kæˈskeɪd/',
    partOfSpeech: 'noun',
    definitionZh: '瀑布',
    examples: ['A cascade of water.'],
    difficulty: 2,
  },
  {
    id: 'v-004',
    word: 'diligent',
    phonetic: '/ˈdɪlɪdʒənt/',
    partOfSpeech: 'adjective',
    definitionZh: '勤奋的',
    examples: ['A diligent student.'],
    difficulty: 2,
  },
  {
    id: 'v-005',
    word: 'ephemeral',
    phonetic: '/ɪˈfemərəl/',
    partOfSpeech: 'adjective',
    definitionZh: '短暂的',
    examples: ['Ephemeral beauty.'],
    difficulty: 4,
  },
] as const;

describe('cardSeeder', () => {
  describe('seedNewCards', () => {
    let emptyIds: ReadonlySet<string>;

    beforeEach(() => {
      emptyIds = new Set<string>();
    });

    it('creates SRS cards from vocabulary entries', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, 5);

      expect(cards).toHaveLength(5);
      expect(cards[0]!.vocabularyId).toBe('v-001');
      expect(cards[0]!.word).toBe('abandon');
      expect(cards[0]!.easeFactor).toBe(2.5);
      expect(cards[0]!.interval).toBe(0);
      expect(cards[0]!.repetitions).toBe(0);
      expect(cards[0]!.isLeech).toBe(false);
    });

    it('sorts by difficulty (easiest first)', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, 5);

      // difficulty order: 1, 2, 2, 3, 4
      expect(cards[0]!.word).toBe('abandon');       // difficulty 1
      expect(cards[1]!.word).toBe('cascade');        // difficulty 2
      expect(cards[2]!.word).toBe('diligent');       // difficulty 2
      expect(cards[3]!.word).toBe('benevolent');     // difficulty 3
      expect(cards[4]!.word).toBe('ephemeral');      // difficulty 4
    });

    it('sorts malformed difficulty entries after valid finite difficulties', () => {
      const malformedFirst = [
        { ...MOCK_VOCAB[1]!, id: 'bad-nan', difficulty: Number.NaN },
        { ...MOCK_VOCAB[0]!, id: 'valid-easy', difficulty: 1 },
        { ...MOCK_VOCAB[2]!, id: 'bad-infinity', difficulty: Number.POSITIVE_INFINITY },
        { ...MOCK_VOCAB[4]!, id: 'valid-hard', difficulty: 4 },
        { ...MOCK_VOCAB[3]!, id: 'bad-negative', difficulty: -2 },
      ];

      const cards = seedNewCards(malformedFirst, emptyIds, 2);

      expect(cards.map((card) => card.vocabularyId)).toEqual(['valid-easy', 'valid-hard']);
    });

    it('respects the limit parameter', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, 3);

      expect(cards).toHaveLength(3);
    });

    it('excludes existing vocabulary IDs', () => {
      const existingIds = new Set(['v-001', 'v-003']);
      const cards = seedNewCards(MOCK_VOCAB, existingIds, 10);

      expect(cards).toHaveLength(3);
      expect(cards.every((c) => !existingIds.has(c.vocabularyId))).toBe(true);
    });

    it('returns empty array when all IDs exist', () => {
      const allIds = new Set(MOCK_VOCAB.map((v) => v.id));
      const cards = seedNewCards(MOCK_VOCAB, allIds, 10);

      expect(cards).toHaveLength(0);
    });

    it('returns empty array for zero limit', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, 0);

      expect(cards).toHaveLength(0);
    });

    it('returns empty array for negative limit', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, -5);

      expect(cards).toHaveLength(0);
    });

    it('returns empty array for non-finite negative or NaN limits', () => {
      expect(seedNewCards(MOCK_VOCAB, emptyIds, Number.NaN)).toHaveLength(0);
      expect(seedNewCards(MOCK_VOCAB, emptyIds, Number.NEGATIVE_INFINITY)).toHaveLength(0);
    });

    it('treats positive infinity as an unbounded limit', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, Number.POSITIVE_INFINITY);

      expect(cards).toHaveLength(MOCK_VOCAB.length);
    });

    it('floors fractional limits before selecting cards', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, 2.9);

      expect(cards).toHaveLength(2);
      expect(cards.map((card) => card.vocabularyId)).toEqual(['v-001', 'v-003']);
    });

    it('generates unique card IDs with srs- prefix', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, 5);
      const ids = cards.map((c) => c.id);

      expect(new Set(ids).size).toBe(5);
      expect(ids.every((id) => id.startsWith('srs-'))).toBe(true);
    });

    it('sets nextReviewDate to today', () => {
      const today = getLocalDateKey();
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, 3);

      expect(cards.every((c) => c.nextReviewDate === today)).toBe(true);
    });

    it('sets lastReviewDate to null', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, 3);

      expect(cards.every((c) => c.lastReviewDate === null)).toBe(true);
    });

    it('populates display fields from vocabulary entry', () => {
      const cards = seedNewCards(MOCK_VOCAB, emptyIds, 1);
      const card = cards[0]!;

      expect(card.definitionZh).toBe('放弃');
      expect(card.phonetic).toBe('/əˈbændən/');
      expect(card.partOfSpeech).toBe('verb');
      expect(card.examples).toEqual(['He abandoned the project.']);
    });

    it('does not mutate input arrays', () => {
      const vocabCopy = [...MOCK_VOCAB];
      seedNewCards(MOCK_VOCAB, emptyIds, 5);

      expect(MOCK_VOCAB).toEqual(vocabCopy);
    });
  });

  describe('createSrsCardsFromVocabulary', () => {
    it('creates due SRS cards from explicit vocabulary entries without reordering them', () => {
      const cards = createSrsCardsFromVocabulary(
        [MOCK_VOCAB[4]!, MOCK_VOCAB[0]!],
        new Set<string>(),
        {
          today: '2026-04-24',
          sourceContext: {
            type: 'story',
            chapterId: 'chapter-02',
            challengeId: 'vocab-story-1',
            label: 'Library vocabulary challenge',
          },
        },
      );

      expect(cards.map((card) => card.vocabularyId)).toEqual(['v-005', 'v-001']);
      expect(cards[0]).toMatchObject({
        id: 'srs-v-005',
        word: 'ephemeral',
        definitionZh: '短暂的',
        phonetic: '/ɪˈfemərəl/',
        partOfSpeech: 'adjective',
        examples: ['Ephemeral beauty.'],
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        nextReviewDate: '2026-04-24',
        lastReviewDate: null,
        isLeech: false,
        leechCount: 0,
        sourceContext: {
          type: 'story',
          chapterId: 'chapter-02',
          challengeId: 'vocab-story-1',
          label: 'Library vocabulary challenge',
          sentence: 'Ephemeral beauty.',
        },
      });
    });

    it('dedupes explicit entries by vocabulary id and existing vocabulary ids', () => {
      const cards = createSrsCardsFromVocabulary(
        [MOCK_VOCAB[0]!, MOCK_VOCAB[1]!, MOCK_VOCAB[1]!, MOCK_VOCAB[2]!],
        new Set(['v-001']),
        { today: '2026-04-24' },
      );

      expect(cards.map((card) => card.vocabularyId)).toEqual(['v-002', 'v-003']);
    });
  });
});
