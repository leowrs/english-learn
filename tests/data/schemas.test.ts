import { describe, it, expect } from 'vitest';
import {
  vocabularyEntrySchema,
  vocabularyFileSchema,
  grammarQuestionSchema,
  readingPassageSchema,
  readingQuestionSchema,
  characterSchema,
  dialogueNodeSchema,
  dialogueChoiceSchema,
  chapterSchema,
} from '../../src/data/schemas';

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
    definitionZh: '无处不在的',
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
    explanationEn: 'The subjunctive mood requires "were" for hypothetical conditions.',
    explanationZh: '虚拟语气在假设条件中需要使用 were。',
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
      'enabling individuals to share their thoughts with a global audience in real time. However, this shift ' +
      'has also raised concerns about the quality of interpersonal relationships and the spread of misinformation.',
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
    explanationZh: '文章同时呈现了社交媒体的积极和消极方面。',
    questionType: 'main-idea' as const,
  };
}

function validCharacter() {
  return {
    id: 'char-001',
    name: 'Professor Lin',
    nameZh: '林教授',
    role: 'mentor',
    description: 'A wise linguistics professor who guides the player.',
    portraits: {
      neutral: '/assets/portraits/lin-neutral.png',
      happy: '/assets/portraits/lin-happy.png',
    },
  };
}

function validDialogueNode() {
  return {
    id: 'node-001',
    characterId: 'char-001',
    text: 'Welcome to the Department of Linguistics. I have been expecting you.',
    expression: 'neutral',
    nextNodeId: 'node-002',
  };
}

function validDialogueNodeWithChoices() {
  return {
    id: 'node-010',
    characterId: 'char-001',
    text: 'Which path will you take?',
    choices: [
      { text: 'The library', nextNodeId: 'node-011' },
      {
        text: 'The hidden archive',
        nextNodeId: 'node-012',
        requiredSkill: 'reading' as const,
        requiredLevel: 3,
        isHidden: true,
      },
    ],
  };
}

function validChapter() {
  return {
    id: 'ch-01',
    number: 1,
    title: 'The Awakening',
    titleZh: '觉醒',
    requiredSkills: {},
    nodes: [validDialogueNode()],
    characters: ['char-001'],
  };
}

// ---------------------------------------------------------------------------
// Vocabulary schema tests
// ---------------------------------------------------------------------------

describe('vocabularyEntrySchema', () => {
  it('accepts a valid vocabulary entry', () => {
    const result = vocabularyEntrySchema.safeParse(validVocabularyEntry());
    expect(result.success).toBe(true);
  });

  it('accepts entry with optional sourceUrl', () => {
    const entry = {
      ...validVocabularyEntry(),
      sourceUrl: 'https://example.com/word',
    };
    const result = vocabularyEntrySchema.safeParse(entry);
    expect(result.success).toBe(true);
  });

  it('applies default values for optional arrays', () => {
    const { collocations, tags, chapterIds, ...minimal } = validVocabularyEntry();
    const result = vocabularyEntrySchema.safeParse(minimal);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.collocations).toEqual([]);
      expect(result.data.tags).toEqual([]);
      expect(result.data.chapterIds).toEqual([]);
    }
  });

  it('rejects entry with missing word', () => {
    const { word, ...noWord } = validVocabularyEntry();
    const result = vocabularyEntrySchema.safeParse(noWord);
    expect(result.success).toBe(false);
  });

  it('rejects entry with empty word', () => {
    const entry = { ...validVocabularyEntry(), word: '' };
    const result = vocabularyEntrySchema.safeParse(entry);
    expect(result.success).toBe(false);
  });

  it('rejects entry with empty examples array', () => {
    const entry = { ...validVocabularyEntry(), examples: [] };
    const result = vocabularyEntrySchema.safeParse(entry);
    expect(result.success).toBe(false);
  });

  it('rejects entry with more than 5 examples', () => {
    const entry = {
      ...validVocabularyEntry(),
      examples: ['a', 'b', 'c', 'd', 'e', 'f'],
    };
    const result = vocabularyEntrySchema.safeParse(entry);
    expect(result.success).toBe(false);
  });

  it('rejects entry with difficulty out of range', () => {
    const tooLow = { ...validVocabularyEntry(), difficulty: 0 };
    const tooHigh = { ...validVocabularyEntry(), difficulty: 6 };
    expect(vocabularyEntrySchema.safeParse(tooLow).success).toBe(false);
    expect(vocabularyEntrySchema.safeParse(tooHigh).success).toBe(false);
  });

  it('rejects entry with invalid partOfSpeech', () => {
    const entry = { ...validVocabularyEntry(), partOfSpeech: 'article' };
    const result = vocabularyEntrySchema.safeParse(entry);
    expect(result.success).toBe(false);
  });

  it('rejects entry with invalid source', () => {
    const entry = { ...validVocabularyEntry(), source: 'unknown' };
    const result = vocabularyEntrySchema.safeParse(entry);
    expect(result.success).toBe(false);
  });

  it('rejects entry with invalid sourceUrl', () => {
    const entry = { ...validVocabularyEntry(), sourceUrl: 'not-a-url' };
    const result = vocabularyEntrySchema.safeParse(entry);
    expect(result.success).toBe(false);
  });

  it('validates a file (array) of vocabulary entries', () => {
    const result = vocabularyFileSchema.safeParse([
      validVocabularyEntry(),
      { ...validVocabularyEntry(), id: 'vocab-002', word: 'ephemeral' },
    ]);
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Grammar schema tests
// ---------------------------------------------------------------------------

describe('grammarQuestionSchema', () => {
  it('accepts a valid grammar question', () => {
    const result = grammarQuestionSchema.safeParse(validGrammarQuestion());
    expect(result.success).toBe(true);
  });

  it('applies default value for tags', () => {
    const { tags, ...noTags } = validGrammarQuestion();
    const result = grammarQuestionSchema.safeParse(noTags);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tags).toEqual([]);
    }
  });

  it('rejects question with correctIndex out of range (negative)', () => {
    const q = { ...validGrammarQuestion(), correctIndex: -1 };
    expect(grammarQuestionSchema.safeParse(q).success).toBe(false);
  });

  it('rejects question with correctIndex out of range (too high)', () => {
    const q = { ...validGrammarQuestion(), correctIndex: 4 };
    expect(grammarQuestionSchema.safeParse(q).success).toBe(false);
  });

  it('rejects question with non-integer correctIndex', () => {
    const q = { ...validGrammarQuestion(), correctIndex: 1.5 };
    expect(grammarQuestionSchema.safeParse(q).success).toBe(false);
  });

  it('rejects question with stem too short', () => {
    const q = { ...validGrammarQuestion(), stem: 'Short' };
    expect(grammarQuestionSchema.safeParse(q).success).toBe(false);
  });

  it('rejects question with wrong number of options', () => {
    const q = { ...validGrammarQuestion(), options: ['a', 'b', 'c'] };
    expect(grammarQuestionSchema.safeParse(q).success).toBe(false);
  });

  it('rejects question with invalid category', () => {
    const q = { ...validGrammarQuestion(), category: 'spelling' };
    expect(grammarQuestionSchema.safeParse(q).success).toBe(false);
  });

  it('rejects question with difficulty out of range', () => {
    const q = { ...validGrammarQuestion(), difficulty: 0 };
    expect(grammarQuestionSchema.safeParse(q).success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Reading schema tests
// ---------------------------------------------------------------------------

describe('readingPassageSchema', () => {
  it('accepts a valid reading passage', () => {
    const result = readingPassageSchema.safeParse(validReadingPassage());
    expect(result.success).toBe(true);
  });

  it('accepts passage with optional fleschKincaid', () => {
    const passage = { ...validReadingPassage(), fleschKincaid: 65.2 };
    const result = readingPassageSchema.safeParse(passage);
    expect(result.success).toBe(true);
  });

  it('rejects passage with content too short', () => {
    const passage = { ...validReadingPassage(), content: 'Too short.' };
    expect(readingPassageSchema.safeParse(passage).success).toBe(false);
  });

  it('rejects passage with invalid genre', () => {
    const passage = { ...validReadingPassage(), genre: 'poetry' };
    expect(readingPassageSchema.safeParse(passage).success).toBe(false);
  });

  it('rejects passage with zero wordCount', () => {
    const passage = { ...validReadingPassage(), wordCount: 0 };
    expect(readingPassageSchema.safeParse(passage).success).toBe(false);
  });

  it('rejects passage with negative wordCount', () => {
    const passage = { ...validReadingPassage(), wordCount: -10 };
    expect(readingPassageSchema.safeParse(passage).success).toBe(false);
  });
});

describe('readingQuestionSchema', () => {
  it('accepts a valid reading question', () => {
    const result = readingQuestionSchema.safeParse(validReadingQuestion());
    expect(result.success).toBe(true);
  });

  it('rejects question with invalid questionType', () => {
    const q = { ...validReadingQuestion(), questionType: 'opinion' };
    expect(readingQuestionSchema.safeParse(q).success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Story / dialogue schema tests
// ---------------------------------------------------------------------------

describe('characterSchema', () => {
  it('accepts a valid character', () => {
    const result = characterSchema.safeParse(validCharacter());
    expect(result.success).toBe(true);
  });

  it('accepts character with empty portraits', () => {
    const char = { ...validCharacter(), portraits: {} };
    const result = characterSchema.safeParse(char);
    expect(result.success).toBe(true);
  });

  it('rejects character missing name', () => {
    const { name, ...noName } = validCharacter();
    expect(characterSchema.safeParse(noName).success).toBe(false);
  });
});

describe('dialogueNodeSchema', () => {
  it('accepts a simple dialogue node', () => {
    const result = dialogueNodeSchema.safeParse(validDialogueNode());
    expect(result.success).toBe(true);
  });

  it('accepts a narrator node (no characterId)', () => {
    const { characterId, ...narrator } = validDialogueNode();
    const result = dialogueNodeSchema.safeParse(narrator);
    expect(result.success).toBe(true);
  });

  it('accepts a node with choices', () => {
    const result = dialogueNodeSchema.safeParse(validDialogueNodeWithChoices());
    expect(result.success).toBe(true);
  });

  it('accepts a node with triggerChallenge', () => {
    const node = {
      ...validDialogueNode(),
      triggerChallenge: { type: 'grammar' as const, challengeId: 'gram-001' },
    };
    const result = dialogueNodeSchema.safeParse(node);
    expect(result.success).toBe(true);
  });

  it('accepts a node with skillGate', () => {
    const node = {
      ...validDialogueNode(),
      skillGate: {
        skill: 'reading' as const,
        minLevel: 3,
        failNodeId: 'node-fail',
      },
    };
    const result = dialogueNodeSchema.safeParse(node);
    expect(result.success).toBe(true);
  });

  it('rejects skillGate with invalid skill', () => {
    const node = {
      ...validDialogueNode(),
      skillGate: {
        skill: 'cooking',
        minLevel: 1,
        failNodeId: 'node-fail',
      },
    };
    expect(dialogueNodeSchema.safeParse(node).success).toBe(false);
  });

  it('rejects triggerChallenge with invalid type', () => {
    const node = {
      ...validDialogueNode(),
      triggerChallenge: { type: 'dancing', challengeId: 'x' },
    };
    expect(dialogueNodeSchema.safeParse(node).success).toBe(false);
  });
});

describe('dialogueChoiceSchema', () => {
  it('accepts a minimal choice', () => {
    const result = dialogueChoiceSchema.safeParse({
      text: 'Go left',
      nextNodeId: 'node-100',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isHidden).toBe(false);
    }
  });

  it('accepts a choice with all optional fields', () => {
    const result = dialogueChoiceSchema.safeParse({
      text: 'Enter the archive',
      nextNodeId: 'node-200',
      requiredSkill: 'lexicon',
      requiredLevel: 5,
      isHidden: true,
    });
    expect(result.success).toBe(true);
  });

  it('rejects a choice with invalid requiredSkill', () => {
    const result = dialogueChoiceSchema.safeParse({
      text: 'Fly away',
      nextNodeId: 'node-300',
      requiredSkill: 'flying',
    });
    expect(result.success).toBe(false);
  });
});

describe('chapterSchema', () => {
  it('accepts a valid chapter', () => {
    const result = chapterSchema.safeParse(validChapter());
    expect(result.success).toBe(true);
  });

  it('applies default for requiredSkills', () => {
    const { requiredSkills, ...noSkills } = validChapter();
    const result = chapterSchema.safeParse(noSkills);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.requiredSkills).toEqual({});
    }
  });

  it('accepts a chapter with requiredSkills', () => {
    const chapter = {
      ...validChapter(),
      requiredSkills: { reading: 2, grammar: 3 },
    };
    const result = chapterSchema.safeParse(chapter);
    expect(result.success).toBe(true);
  });

  it('rejects chapter with number out of range', () => {
    const ch = { ...validChapter(), number: 0 };
    expect(chapterSchema.safeParse(ch).success).toBe(false);

    const ch2 = { ...validChapter(), number: 11 };
    expect(chapterSchema.safeParse(ch2).success).toBe(false);
  });

  it('rejects chapter with non-integer number', () => {
    const ch = { ...validChapter(), number: 1.5 };
    expect(chapterSchema.safeParse(ch).success).toBe(false);
  });

  it('accepts chapter with empty nodes array', () => {
    const ch = { ...validChapter(), nodes: [] };
    const result = chapterSchema.safeParse(ch);
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Edge cases
// ---------------------------------------------------------------------------

describe('edge cases', () => {
  it('vocabulary: boundary difficulty values (1 and 5)', () => {
    const low = { ...validVocabularyEntry(), difficulty: 1 };
    const high = { ...validVocabularyEntry(), difficulty: 5 };
    expect(vocabularyEntrySchema.safeParse(low).success).toBe(true);
    expect(vocabularyEntrySchema.safeParse(high).success).toBe(true);
  });

  it('grammar: boundary correctIndex values (0 and 3)', () => {
    const zero = { ...validGrammarQuestion(), correctIndex: 0 };
    const three = { ...validGrammarQuestion(), correctIndex: 3 };
    expect(grammarQuestionSchema.safeParse(zero).success).toBe(true);
    expect(grammarQuestionSchema.safeParse(three).success).toBe(true);
  });

  it('vocabulary: exactly 5 examples is valid', () => {
    const entry = {
      ...validVocabularyEntry(),
      examples: ['a', 'b', 'c', 'd', 'e'],
    };
    expect(vocabularyEntrySchema.safeParse(entry).success).toBe(true);
  });

  it('vocabulary: exactly 1 example is valid', () => {
    const entry = {
      ...validVocabularyEntry(),
      examples: ['single example'],
    };
    expect(vocabularyEntrySchema.safeParse(entry).success).toBe(true);
  });

  it('reading passage: content exactly 100 chars is valid', () => {
    const content = 'A'.repeat(100);
    const passage = { ...validReadingPassage(), content };
    expect(readingPassageSchema.safeParse(passage).success).toBe(true);
  });

  it('reading passage: content 99 chars is rejected', () => {
    const content = 'A'.repeat(99);
    const passage = { ...validReadingPassage(), content };
    expect(readingPassageSchema.safeParse(passage).success).toBe(false);
  });

  it('grammar: stem exactly 10 chars is valid', () => {
    const q = { ...validGrammarQuestion(), stem: 'A'.repeat(10) };
    expect(grammarQuestionSchema.safeParse(q).success).toBe(true);
  });

  it('grammar: stem 9 chars is rejected', () => {
    const q = { ...validGrammarQuestion(), stem: 'A'.repeat(9) };
    expect(grammarQuestionSchema.safeParse(q).success).toBe(false);
  });

  it('all partOfSpeech values are accepted', () => {
    const values = [
      'noun', 'verb', 'adjective', 'adverb', 'preposition',
      'conjunction', 'pronoun', 'determiner', 'interjection', 'phrase',
    ] as const;
    for (const pos of values) {
      const entry = { ...validVocabularyEntry(), partOfSpeech: pos };
      expect(vocabularyEntrySchema.safeParse(entry).success).toBe(true);
    }
  });

  it('all grammar categories are accepted', () => {
    const categories = [
      'subjunctive', 'non-finite', 'clause', 'tense',
      'article', 'preposition', 'agreement',
      'situational-grammar', 'contextual-tense', 'pragmatic-grammar',
      'conditional-in-context', 'relative-clauses-in-context',
    ] as const;
    for (const cat of categories) {
      const q = { ...validGrammarQuestion(), category: cat };
      expect(grammarQuestionSchema.safeParse(q).success).toBe(true);
    }
  });

  it('all skill enum values are accepted in dialogueChoice', () => {
    const skills = [
      'hearing', 'reading', 'grammar', 'lexicon', 'expression', 'synthesis',
    ] as const;
    for (const skill of skills) {
      const choice = {
        text: 'Test',
        nextNodeId: 'n-1',
        requiredSkill: skill,
      };
      expect(dialogueChoiceSchema.safeParse(choice).success).toBe(true);
    }
  });
});
