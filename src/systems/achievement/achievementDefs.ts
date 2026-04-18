/**
 * Achievement definitions — all available achievements in the game.
 */

export interface AchievementDef {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: 'learning' | 'streak' | 'mastery' | 'exploration';
  readonly xpReward: number;
  /** Condition function: receives game stats and returns true if unlocked. */
  readonly condition: (stats: AchievementCheckStats) => boolean;
}

/** Stats snapshot passed to achievement condition functions. */
export interface AchievementCheckStats {
  readonly totalAnswered: number;
  readonly totalCorrect: number;
  readonly streakDays: number;
  readonly completedChapters: readonly string[];
  readonly skillLevels: Readonly<Record<string, number>>;
  /** Correctly answered grammar questions. */
  readonly grammarAnswered: number;
  /** Total reading questions attempted. */
  readonly readingAnswered: number;
  /** Correctly answered vocabulary questions. */
  readonly vocabularyAnswered: number;
  /** Total cloze exercises attempted. */
  readonly clozeAnswered: number;
  /** Total writing exercises attempted. */
  readonly writingAnswered: number;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // Learning quantity achievements
  {
    id: 'first-steps',
    title: 'First Steps',
    description: 'Complete your first challenge question',
    category: 'learning',
    xpReward: 10,
    condition: (s) => s.totalAnswered >= 1,
  },
  {
    id: 'diligent-scholar',
    title: 'Diligent Scholar',
    description: 'Complete 50 challenge questions',
    category: 'learning',
    xpReward: 50,
    condition: (s) => s.totalAnswered >= 50,
  },
  {
    id: 'century-mark',
    title: 'Century Mark',
    description: 'Complete 100 challenge questions',
    category: 'learning',
    xpReward: 100,
    condition: (s) => s.totalAnswered >= 100,
  },
  {
    id: 'knowledge-seeker',
    title: 'Knowledge Seeker',
    description: 'Complete 250 challenge questions',
    category: 'learning',
    xpReward: 200,
    condition: (s) => s.totalAnswered >= 250,
  },
  {
    id: 'master-scholar',
    title: 'Master Scholar',
    description: 'Complete 500 challenge questions',
    category: 'learning',
    xpReward: 500,
    condition: (s) => s.totalAnswered >= 500,
  },

  // Streak achievements
  {
    id: 'streak-3',
    title: 'Three-Day Streak',
    description: 'Maintain a 3-day learning streak',
    category: 'streak',
    xpReward: 30,
    condition: (s) => s.streakDays >= 3,
  },
  {
    id: 'streak-7',
    title: 'Weekly Warrior',
    description: 'Maintain a 7-day learning streak',
    category: 'streak',
    xpReward: 70,
    condition: (s) => s.streakDays >= 7,
  },
  {
    id: 'streak-14',
    title: 'Fortnight Focus',
    description: 'Maintain a 14-day learning streak',
    category: 'streak',
    xpReward: 150,
    condition: (s) => s.streakDays >= 14,
  },
  {
    id: 'streak-30',
    title: 'Monthly Master',
    description: 'Maintain a 30-day learning streak',
    category: 'streak',
    xpReward: 300,
    condition: (s) => s.streakDays >= 30,
  },

  // Mastery achievements
  {
    id: 'grammar-ace',
    title: 'Grammar Ace',
    description: 'Answer 30 grammar questions correctly',
    category: 'mastery',
    xpReward: 80,
    condition: (s) => s.grammarAnswered >= 30,
  },
  {
    id: 'bookworm',
    title: 'Bookworm',
    description: 'Complete 20 reading comprehension questions',
    category: 'mastery',
    xpReward: 80,
    condition: (s) => s.readingAnswered >= 20,
  },
  {
    id: 'word-collector',
    title: 'Word Collector',
    description: 'Answer 30 vocabulary questions correctly',
    category: 'mastery',
    xpReward: 80,
    condition: (s) => s.vocabularyAnswered >= 30,
  },
  {
    id: 'fill-master',
    title: 'Fill Master',
    description: 'Complete 20 cloze fill-in-the-blank exercises',
    category: 'mastery',
    xpReward: 80,
    condition: (s) => s.clozeAnswered >= 20,
  },
  {
    id: 'skilled-writer',
    title: 'Skilled Writer',
    description: 'Complete 10 writing exercises',
    category: 'mastery',
    xpReward: 100,
    condition: (s) => s.writingAnswered >= 10,
  },
  {
    id: 'skill-level-5',
    title: 'Rising Star',
    description: 'Reach level 5 in any skill dimension',
    category: 'mastery',
    xpReward: 150,
    condition: (s) => Object.values(s.skillLevels).some((lv) => lv >= 5),
  },
  {
    id: 'all-skills-3',
    title: 'Well-Rounded',
    description: 'Reach level 3 in all skill dimensions',
    category: 'mastery',
    xpReward: 200,
    condition: (s) => Object.values(s.skillLevels).every((lv) => lv >= 3),
  },

  // Exploration achievements
  {
    id: 'chapter-1-complete',
    title: 'Chapter 1 Clear',
    description: 'Complete Chapter 1 of the story',
    category: 'exploration',
    xpReward: 50,
    condition: (s) => s.completedChapters.includes('chapter-01'),
  },
  {
    id: 'chapter-2-complete',
    title: 'Chapter 2 Clear',
    description: 'Complete Chapter 2 of the story',
    category: 'exploration',
    xpReward: 50,
    condition: (s) => s.completedChapters.includes('chapter-02'),
  },
  {
    id: 'chapter-3-complete',
    title: 'Chapter 3 Clear',
    description: 'Complete Chapter 3 of the story',
    category: 'exploration',
    xpReward: 75,
    condition: (s) => s.completedChapters.includes('chapter-03'),
  },
  {
    id: 'perfect-accuracy',
    title: 'Perfect Round',
    description: 'Achieve 100% accuracy in at least 10 consecutive answers',
    category: 'mastery',
    xpReward: 120,
    condition: (s) => s.totalCorrect >= 10 && s.totalAnswered >= 10 && s.totalCorrect === s.totalAnswered,
  },
];
