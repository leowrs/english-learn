import { describe, it, expect } from 'vitest';
import {
  loadVocabulary,
  loadGrammarQuestions,
  loadReadingPassages,
  loadReadingQuestions,
  loadListeningQuestions,
  filterByDifficulty,
  filterByTags,
} from '../../src/data/contentLoader';

// ---------------------------------------------------------------------------
// Helpers: valid fixtures
// ---------------------------------------------------------------------------

function validVocabularyEntry() {
  return {
    id: 'vocab-001',
    word: 'ubiquitous',
    phonetic: '/ju:bIkwItes/',
    partOfSpeech: 'adjective' as const,
    definitionEn: 'Present, appearing, or found everywhere.',
    definitionZh: '\u65e0\u5904\u4e0d\u5728\u7684',
    examples: ['Smartphones have become ubiquitous in modern society.'],
    collocations: ['ubiquitous presence'],
    difficulty: 3,
    tags: ['advanced'],
    source: 'manual' as const,
    chapterIds: ['ch-01'],
  };
}

function validGrammarQuestion() {
  return {
    id: 'gram-001',
    category: 'subjunctive' as const,
    stem: 'If I ___ you, I would accept the offer without hesitation.',
    options: ['am', 'was', 'were', 'be'] as [string, string, string, string],
    correctIndex: 2,
    explanationEn: 'The subjunctive mood requires were for hypothetical conditions.',
    explanationZh: '\u865a\u62df\u8bed\u6c14\u5728\u5047\u8bbe\u6761\u4ef6\u4e2d\u9700\u8981\u4f7f\u7528 were\u3002',
    difficulty: 2,
    relatedRule: 'subjunctive-conditional',
    source: 'manual' as const,
    tags: ['subjunctive'],
  };
}

function validReadingPassage() {
  return {
    id: 'read-001',
    title: 'The Impact of Social Media on Modern Communication',
    content:
      'Social media has fundamentally transformed the way people communicate in the twenty-first century. ' +
      'Platforms such as Twitter, Facebook, and Instagram have created new channels for self-expression, ' +
      'enabling individuals to share their thoughts with a global audience in real time.',
    difficulty: 3,
    genre: 'argumentative' as const,
    wordCount: 350,
    source: 'ai-generated' as const,
  };
}

function validReadingQuestion() {
  return {
    id: 'rq-001',
    passageId: 'read-001',
    stem: 'What is the main argument of the passage?',
    options: [
      'Social media is entirely harmful.',
      'Social media has both benefits and drawbacks for communication.',
      'People should stop using social media.',
      'Traditional media is better than social media.',
    ] as [string, string, string, string],
    correctIndex: 1,
    explanationEn: 'The passage presents both positive and negative aspects of social media.',
    explanationZh: '\u6587\u7ae0\u540c\u65f6\u5448\u73b0\u4e86\u793e\u4ea4\u5a92\u4f53\u7684\u79ef\u6781\u548c\u6d88\u6781\u65b9\u9762\u3002',
    questionType: 'main-idea' as const,
  };
}

function validListeningQuestion() {
  return {
    id: 'listen-001',
    sentence: 'The meeting has been moved to Thursday afternoon.',
    translation: '会议已经改到周四下午。',
    distractors: [
      '会议将在周四上午开始。',
      '会议已经被永久取消。',
      '会议地点改到了另一栋楼。',
    ] as [string, string, string],
    difficulty: 2,
    tags: ['daily'],
  };
}

// ---------------------------------------------------------------------------
// loadVocabulary
// ---------------------------------------------------------------------------

describe('loadVocabulary', () => {
  it('parses a valid vocabulary array', () => {
    const json = JSON.stringify([validVocabularyEntry()]);
    const { items, errors } = loadVocabulary(json);
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(0);
    expect(items[0]!.word).toBe('ubiquitous');
  });

  it('parses multiple valid entries', () => {
    const entries = [
      validVocabularyEntry(),
      { ...validVocabularyEntry(), id: 'vocab-002', word: 'ephemeral' },
    ];
    const { items, errors } = loadVocabulary(JSON.stringify(entries));
    expect(items).toHaveLength(2);
    expect(errors).toHaveLength(0);
  });

  it('uses default fileName when not provided', () => {
    const { errors } = loadVocabulary(JSON.stringify('not-array'));
    expect(errors[0]!.file).toBe('vocabulary.json');
  });

  it('uses custom fileName when provided', () => {
    const { errors } = loadVocabulary(JSON.stringify('not-array'), 'custom.json');
    expect(errors[0]!.file).toBe('custom.json');
  });

  it('returns error for non-array input (object)', () => {
    const { items, errors } = loadVocabulary(JSON.stringify({ key: 'value' }));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0]!.errors).toContain('Expected an array');
  });

  it('returns error for non-array input (string)', () => {
    const { items, errors } = loadVocabulary(JSON.stringify('hello'));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0]!.errors).toContain('Expected an array');
  });

  it('handles empty array', () => {
    const { items, errors } = loadVocabulary(JSON.stringify([]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(0);
  });

  it('rejects entry missing required word field', () => {
    const { word, ...noWord } = validVocabularyEntry();
    const { items, errors } = loadVocabulary(JSON.stringify([noWord]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with empty word', () => {
    const entry = { ...validVocabularyEntry(), word: '' };
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with empty definitionEn', () => {
    const entry = { ...validVocabularyEntry(), definitionEn: '' };
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with empty definitionZh', () => {
    const entry = { ...validVocabularyEntry(), definitionZh: '' };
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with empty examples array', () => {
    const entry = { ...validVocabularyEntry(), examples: [] };
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with more than 5 examples', () => {
    const entry = { ...validVocabularyEntry(), examples: ['a', 'b', 'c', 'd', 'e', 'f'] };
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with wrong type for difficulty', () => {
    const entry = JSON.parse(JSON.stringify(validVocabularyEntry())) as Record<string, unknown>;
    entry.difficulty = 'hard';
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with difficulty out of range (too low)', () => {
    const entry = { ...validVocabularyEntry(), difficulty: 0 };
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with difficulty out of range (too high)', () => {
    const entry = { ...validVocabularyEntry(), difficulty: 6 };
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with invalid partOfSpeech', () => {
    const entry = { ...validVocabularyEntry(), partOfSpeech: 'article' as const };
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects entry with invalid source', () => {
    const entry = { ...validVocabularyEntry(), source: 'unknown' as const };
    const { items, errors } = loadVocabulary(JSON.stringify([entry]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('collects valid items and errors separately for mixed input', () => {
    const valid = validVocabularyEntry();
    const invalid = { ...validVocabularyEntry(), id: 'vocab-bad', word: '' };
    const { items, errors } = loadVocabulary(JSON.stringify([valid, invalid]));
    expect(items).toHaveLength(1);
    expect(items[0]!.id).toBe('vocab-001');
    expect(errors).toHaveLength(1);
  });

  it('reports correct item index in error messages', () => {
    const valid = validVocabularyEntry();
    const invalid = { ...validVocabularyEntry(), id: 'vocab-bad', word: '' };
    const { errors } = loadVocabulary(JSON.stringify([valid, invalid]));
    expect(errors[0]!.errors[0]).toMatch(/^\[1\]\./);
  });

  it('applies default values for optional array fields', () => {
    const { collocations, tags, chapterIds, ...minimal } = validVocabularyEntry();
    const { items } = loadVocabulary(JSON.stringify([minimal]));
    expect(items).toHaveLength(1);
    expect(items[0]!.collocations).toEqual([]);
    expect(items[0]!.tags).toEqual([]);
    expect(items[0]!.chapterIds).toEqual([]);
  });

  it('returns errors on invalid JSON string', () => {
    const { items, errors } = loadVocabulary('{not valid json');
    expect(items).toHaveLength(0);
    expect(errors.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// loadGrammarQuestions
// ---------------------------------------------------------------------------

describe('loadGrammarQuestions', () => {
  it('parses a valid grammar question array', () => {
    const json = JSON.stringify([validGrammarQuestion()]);
    const { items, errors } = loadGrammarQuestions(json);
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(0);
    expect(items[0]!.category).toBe('subjunctive');
  });

  it('uses default fileName when not provided', () => {
    const { errors } = loadGrammarQuestions(JSON.stringify('not-array'));
    expect(errors[0]!.file).toBe('grammar.json');
  });

  it('handles empty array', () => {
    const { items, errors } = loadGrammarQuestions(JSON.stringify([]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(0);
  });

  it('returns error for non-array input', () => {
    const { items, errors } = loadGrammarQuestions(JSON.stringify(42));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0]!.errors).toContain('Expected an array');
  });

  it('rejects question with stem too short (< 10 chars)', () => {
    const q = { ...validGrammarQuestion(), stem: 'Short' };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('accepts question with stem exactly 10 chars', () => {
    const q = { ...validGrammarQuestion(), stem: 'A'.repeat(10) };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(0);
  });

  it('rejects question with stem 9 chars', () => {
    const q = { ...validGrammarQuestion(), stem: 'A'.repeat(9) };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with correctIndex negative', () => {
    const q = { ...validGrammarQuestion(), correctIndex: -1 };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with correctIndex too high', () => {
    const q = { ...validGrammarQuestion(), correctIndex: 4 };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('accepts correctIndex at boundary 0', () => {
    const q = { ...validGrammarQuestion(), correctIndex: 0 };
    const { items } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(1);
  });

  it('accepts correctIndex at boundary 3', () => {
    const q = { ...validGrammarQuestion(), correctIndex: 3 };
    const { items } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(1);
  });

  it('rejects question with non-integer correctIndex', () => {
    const q = { ...validGrammarQuestion(), correctIndex: 1.5 };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with wrong number of options (3 instead of 4)', () => {
    const q = { ...validGrammarQuestion(), options: ['a', 'b', 'c'] };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with wrong number of options (5 instead of 4)', () => {
    const q = { ...validGrammarQuestion(), options: ['a', 'b', 'c', 'd', 'e'] };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with invalid category', () => {
    const q = { ...validGrammarQuestion(), category: 'spelling' as const };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with explanationEn too short', () => {
    const q = { ...validGrammarQuestion(), explanationEn: 'Short' };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with explanationZh too short', () => {
    const q = { ...validGrammarQuestion(), explanationZh: 'AB' };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with difficulty out of range', () => {
    const q = { ...validGrammarQuestion(), difficulty: 0 };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('accepts all valid grammar categories', () => {
    const categories = [
      'subjunctive', 'non-finite', 'clause', 'tense',
      'article', 'preposition', 'agreement',
    ] as const;
    for (const cat of categories) {
      const q = { ...validGrammarQuestion(), category: cat, id: 'gram-' + cat };
      const { items } = loadGrammarQuestions(JSON.stringify([q]));
      expect(items).toHaveLength(1);
    }
  });

  it('collects valid items and errors separately for mixed input', () => {
    const valid = validGrammarQuestion();
    const invalid = { ...validGrammarQuestion(), id: 'gram-bad', stem: 'Short' };
    const { items, errors } = loadGrammarQuestions(JSON.stringify([valid, invalid]));
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(1);
  });

  it('applies default for tags when omitted', () => {
    const { tags, ...noTags } = validGrammarQuestion();
    const { items } = loadGrammarQuestions(JSON.stringify([noTags]));
    expect(items).toHaveLength(1);
    expect(items[0]!.tags).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// loadReadingPassages
// ---------------------------------------------------------------------------

describe('loadReadingPassages', () => {
  it('parses a valid reading passage array', () => {
    const json = JSON.stringify([validReadingPassage()]);
    const { items, errors } = loadReadingPassages(json);
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(0);
    expect(items[0]!.genre).toBe('argumentative');
  });

  it('uses default fileName when not provided', () => {
    const { errors } = loadReadingPassages(JSON.stringify('not-array'));
    expect(errors[0]!.file).toBe('passages.json');
  });

  it('handles empty array', () => {
    const { items, errors } = loadReadingPassages(JSON.stringify([]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(0);
  });

  it('returns error for non-array input', () => {
    const { items, errors } = loadReadingPassages(JSON.stringify(null));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0]!.errors).toContain('Expected an array');
  });

  it('rejects passage with content too short (< 100 chars)', () => {
    const passage = { ...validReadingPassage(), content: 'Too short.' };
    const { items, errors } = loadReadingPassages(JSON.stringify([passage]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('accepts passage with content exactly 100 chars', () => {
    const passage = { ...validReadingPassage(), content: 'A'.repeat(100) };
    const { items, errors } = loadReadingPassages(JSON.stringify([passage]));
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(0);
  });

  it('rejects passage with content 99 chars', () => {
    const passage = { ...validReadingPassage(), content: 'A'.repeat(99) };
    const { items, errors } = loadReadingPassages(JSON.stringify([passage]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects passage with invalid genre', () => {
    const passage = { ...validReadingPassage(), genre: 'poetry' as const };
    const { items, errors } = loadReadingPassages(JSON.stringify([passage]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('accepts all valid genres', () => {
    const genres = ['argumentative', 'narrative', 'expository', 'comparative'] as const;
    for (const genre of genres) {
      const passage = { ...validReadingPassage(), genre, id: 'read-' + genre };
      const { items } = loadReadingPassages(JSON.stringify([passage]));
      expect(items).toHaveLength(1);
    }
  });

  it('rejects passage with zero wordCount', () => {
    const passage = { ...validReadingPassage(), wordCount: 0 };
    const { items, errors } = loadReadingPassages(JSON.stringify([passage]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects passage with negative wordCount', () => {
    const passage = { ...validReadingPassage(), wordCount: -10 };
    const { items, errors } = loadReadingPassages(JSON.stringify([passage]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects passage with difficulty out of range', () => {
    const low = { ...validReadingPassage(), difficulty: 0 };
    const high = { ...validReadingPassage(), difficulty: 6 };
    expect(loadReadingPassages(JSON.stringify([low])).items).toHaveLength(0);
    expect(loadReadingPassages(JSON.stringify([high])).items).toHaveLength(0);
  });

  it('accepts passage with optional fleschKincaid', () => {
    const passage = { ...validReadingPassage(), fleschKincaid: 65.2 };
    const { items } = loadReadingPassages(JSON.stringify([passage]));
    expect(items).toHaveLength(1);
    expect(items[0]!.fleschKincaid).toBe(65.2);
  });

  it('accepts passage with optional sourceUrl', () => {
    const passage = { ...validReadingPassage(), sourceUrl: 'https://example.com/article' };
    const { items } = loadReadingPassages(JSON.stringify([passage]));
    expect(items).toHaveLength(1);
  });

  it('collects valid and invalid passages separately', () => {
    const valid = validReadingPassage();
    const invalid = { ...validReadingPassage(), id: 'read-bad', content: 'too short' };
    const { items, errors } = loadReadingPassages(JSON.stringify([valid, invalid]));
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// loadReadingQuestions
// ---------------------------------------------------------------------------

describe('loadReadingQuestions', () => {
  it('parses a valid reading question array', () => {
    const json = JSON.stringify([validReadingQuestion()]);
    const { items, errors } = loadReadingQuestions(json);
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(0);
    expect(items[0]!.questionType).toBe('main-idea');
  });

  it('uses default fileName when not provided', () => {
    const { errors } = loadReadingQuestions(JSON.stringify('not-array'));
    expect(errors[0]!.file).toBe('questions.json');
  });

  it('handles empty array', () => {
    const { items, errors } = loadReadingQuestions(JSON.stringify([]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(0);
  });

  it('returns error for non-array input', () => {
    const { items, errors } = loadReadingQuestions(JSON.stringify(true));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0]!.errors).toContain('Expected an array');
  });

  it('rejects question with invalid questionType', () => {
    const q = { ...validReadingQuestion(), questionType: 'opinion' as const };
    const { items, errors } = loadReadingQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('accepts all valid questionType values', () => {
    const types = ['main-idea', 'detail', 'inference', 'vocabulary'] as const;
    for (const questionType of types) {
      const q = { ...validReadingQuestion(), questionType, id: 'rq-' + questionType };
      const { items } = loadReadingQuestions(JSON.stringify([q]));
      expect(items).toHaveLength(1);
    }
  });

  it('rejects question with correctIndex out of range', () => {
    const q = { ...validReadingQuestion(), correctIndex: 4 };
    const { items, errors } = loadReadingQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with negative correctIndex', () => {
    const q = { ...validReadingQuestion(), correctIndex: -1 };
    const { items, errors } = loadReadingQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question with wrong number of options', () => {
    const q = { ...validReadingQuestion(), options: ['a', 'b', 'c'] };
    const { items, errors } = loadReadingQuestions(JSON.stringify([q]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('rejects question missing passageId', () => {
    const { passageId, ...noPassageId } = validReadingQuestion();
    const { items, errors } = loadReadingQuestions(JSON.stringify([noPassageId]));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
  });

  it('collects valid and invalid questions separately', () => {
    const valid = validReadingQuestion();
    const invalid = { ...validReadingQuestion(), id: 'rq-bad', questionType: 'opinion' as const };
    const { items, errors } = loadReadingQuestions(JSON.stringify([valid, invalid]));
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(1);
  });

  it('reports correct item index in error messages', () => {
    const valid = validReadingQuestion();
    const invalid = { ...validReadingQuestion(), id: 'rq-bad', questionType: 'opinion' as const };
    const { errors } = loadReadingQuestions(JSON.stringify([valid, invalid]));
    expect(errors[0]!.errors[0]).toMatch(/^\[1\]\./);
  });
});

// ---------------------------------------------------------------------------
// loadListeningQuestions
// ---------------------------------------------------------------------------

describe('loadListeningQuestions', () => {
  it('parses a valid listening question object with top-level questions array', () => {
    const json = JSON.stringify({ questions: [validListeningQuestion()] });
    const { items, errors } = loadListeningQuestions(json, 'listening-03.json');
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(0);
    expect(items[0]!.id).toBe('listen-001');
  });

  it('parses a valid listening question array', () => {
    const json = JSON.stringify([validListeningQuestion()]);
    const { items, errors } = loadListeningQuestions(json);
    expect(items).toHaveLength(1);
    expect(errors).toHaveLength(0);
  });

  it('rejects an object without questions array', () => {
    const { items, errors } = loadListeningQuestions(JSON.stringify({ items: [] }));
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0]!.errors).toContain('Expected an array');
  });
});

// ---------------------------------------------------------------------------
// filterByDifficulty
// ---------------------------------------------------------------------------

describe('filterByDifficulty', () => {
  const items = [
    { id: 'a', difficulty: 1, tags: ['easy'] },
    { id: 'b', difficulty: 2, tags: ['easy'] },
    { id: 'c', difficulty: 3, tags: ['medium'] },
    { id: 'd', difficulty: 4, tags: ['hard'] },
    { id: 'e', difficulty: 5, tags: ['hard'] },
  ] as const;

  it('filters items within a normal range', () => {
    const result = filterByDifficulty(items, 2, 4);
    expect(result).toHaveLength(3);
    expect(result.map((r) => r.id)).toEqual(['b', 'c', 'd']);
  });

  it('includes items at exact min boundary', () => {
    const result = filterByDifficulty(items, 3, 5);
    expect(result).toHaveLength(3);
    expect(result[0]!.id).toBe('c');
  });

  it('includes items at exact max boundary', () => {
    const result = filterByDifficulty(items, 1, 3);
    expect(result).toHaveLength(3);
    expect(result[2]!.id).toBe('c');
  });

  it('returns all items when range covers everything', () => {
    const result = filterByDifficulty(items, 1, 5);
    expect(result).toHaveLength(5);
  });

  it('returns single item when min equals max', () => {
    const result = filterByDifficulty(items, 3, 3);
    expect(result).toHaveLength(1);
    expect(result[0]!.id).toBe('c');
  });

  it('returns empty array when no items match', () => {
    const result = filterByDifficulty(items, 6, 10);
    expect(result).toHaveLength(0);
  });

  it('returns empty array when min > max effectively', () => {
    const result = filterByDifficulty(items, 5, 1);
    expect(result).toHaveLength(0);
  });

  it('handles empty input array', () => {
    const result = filterByDifficulty([], 1, 5);
    expect(result).toHaveLength(0);
  });

  it('does not mutate the original array', () => {
    const original = [...items];
    filterByDifficulty(items, 2, 4);
    expect(items).toEqual(original);
  });
});

// ---------------------------------------------------------------------------
// filterByTags
// ---------------------------------------------------------------------------

describe('filterByTags', () => {
  const items = [
    { id: 'a', tags: ['grammar', 'beginner'] },
    { id: 'b', tags: ['vocabulary', 'advanced'] },
    { id: 'c', tags: ['grammar', 'advanced'] },
    { id: 'd', tags: ['reading'] },
    { id: 'e', tags: [] as string[] },
  ];

  it('filters items matching a single tag', () => {
    const result = filterByTags(items, ['grammar']);
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.id)).toEqual(['a', 'c']);
  });

  it('filters items matching any of multiple tags', () => {
    const result = filterByTags(items, ['vocabulary', 'reading']);
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.id)).toEqual(['b', 'd']);
  });

  it('returns items matching at least one tag (OR logic)', () => {
    const result = filterByTags(items, ['beginner', 'advanced']);
    expect(result).toHaveLength(3);
    expect(result.map((r) => r.id)).toEqual(['a', 'b', 'c']);
  });

  it('returns empty array when no items match', () => {
    const result = filterByTags(items, ['nonexistent']);
    expect(result).toHaveLength(0);
  });

  it('returns empty array for empty tags filter', () => {
    const result = filterByTags(items, []);
    expect(result).toHaveLength(0);
  });

  it('does not include items with empty tags array', () => {
    const result = filterByTags(items, ['grammar', 'vocabulary', 'reading']);
    expect(result.find((r) => r.id === 'e')).toBeUndefined();
  });

  it('handles empty input array', () => {
    const result = filterByTags([], ['grammar']);
    expect(result).toHaveLength(0);
  });

  it('does not mutate the original array', () => {
    const original = [...items];
    filterByTags(items, ['grammar']);
    expect(items).toEqual(original);
  });
});
