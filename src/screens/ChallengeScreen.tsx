/**
 * ChallengeScreen -- container screen for grammar, reading, vocabulary, and cloze challenges.
 * Manages question cycling, session scoring, and summary display.
 */

import { useState, useCallback, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { GrammarQuiz } from '../components/mini-games/grammar/GrammarQuiz';
import { ReadingChallenge } from '../components/mini-games/reading/ReadingChallenge';
import { VocabularyQuiz, type VocabQuizQuestion } from '../components/mini-games/vocabulary/VocabularyQuiz';
import { ClozeQuiz } from '../components/mini-games/cloze/ClozeQuiz';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';
import { usePlayerStore, type LearningHistoryEntry } from '../stores/playerStore';
import type { PerformanceRecord } from '../systems/adaptive/difficultyEngine';
import type { GrammarQuestion } from '../data/schemas/grammarSchema';
import type { ReadingPassage, ReadingQuestion } from '../data/schemas/readingSchema';
import type { ClozeQuestion } from '../data/schemas/clozeSchema';
import {
  scoreGrammarSession,
  type GrammarAnswerResult,
  type GrammarSessionResult,
} from '../systems/scoring/grammarScorer';
import {
  scoreReadingSession,
  type ReadingAnswerResult,
  type ReadingSessionResult,
} from '../systems/scoring/readingScorer';
import {
  scoreVocabSession,
  type VocabAnswerResult,
  type VocabSessionResult,
} from '../systems/scoring/vocabScorer';
import {
  scoreClozeSession,
  type ClozeAnswerResult,
  type ClozeSessionResult,
} from '../systems/scoring/clozeScorer';

// --- Prop types ---

interface GrammarChallengeData {
  readonly type: 'grammar';
  readonly questions: readonly GrammarQuestion[];
  readonly passage?: undefined;
  readonly readingQuestions?: undefined;
  readonly vocabQuestions?: undefined;
  readonly clozeQuestions?: undefined;
}

interface ReadingChallengeData {
  readonly type: 'reading';
  readonly passage: ReadingPassage;
  readonly readingQuestions: readonly ReadingQuestion[];
  readonly questions?: undefined;
  readonly vocabQuestions?: undefined;
  readonly clozeQuestions?: undefined;
}

interface VocabChallengeData {
  readonly type: 'vocabulary';
  readonly vocabQuestions: readonly VocabQuizQuestion[];
  readonly questions?: undefined;
  readonly passage?: undefined;
  readonly readingQuestions?: undefined;
  readonly clozeQuestions?: undefined;
}

interface ClozeChallengeData {
  readonly type: 'cloze';
  readonly clozeQuestions: readonly ClozeQuestion[];
  readonly questions?: undefined;
  readonly passage?: undefined;
  readonly readingQuestions?: undefined;
  readonly vocabQuestions?: undefined;
}

type ChallengeData = GrammarChallengeData | ReadingChallengeData | VocabChallengeData | ClozeChallengeData;

export type ChallengeScreenProps = ChallengeData & {
  readonly onContinue: () => void;
};

type Phase = 'playing' | 'summary';

// --- Per-question record for the summary table ---

interface GrammarQuestionRecord {
  readonly questionIndex: number;
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
  readonly timeBonus: number;
}

interface ReadingQuestionRecord {
  readonly questionIndex: number;
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
}

interface VocabQuestionRecord {
  readonly questionIndex: number;
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
  readonly timeBonus: number;
}

interface ClozeQuestionRecord {
  readonly questionIndex: number;
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
}

// --- Component ---

export function ChallengeScreen(props: ChallengeScreenProps) {
  const { type, onContinue } = props;

  const recordPerformance = usePlayerStore((s) => s.recordPerformance);
  const recordLearning = usePlayerStore((s) => s.recordLearning);

  // --- Grammar state ---
  const [grammarIndex, setGrammarIndex] = useState(0);
  const [grammarRecords, setGrammarRecords] = useState<readonly GrammarQuestionRecord[]>([]);
  const [grammarSession, setGrammarSession] = useState<GrammarSessionResult | null>(null);

  // --- Reading state ---
  const [readingRecords, setReadingRecords] = useState<readonly ReadingQuestionRecord[]>([]);
  const [readingSession, setReadingSession] = useState<ReadingSessionResult | null>(null);

  // --- Vocabulary state ---
  const [vocabIndex, setVocabIndex] = useState(0);
  const [vocabRecords, setVocabRecords] = useState<readonly VocabQuestionRecord[]>([]);
  const [vocabSession, setVocabSession] = useState<VocabSessionResult | null>(null);

  // --- Cloze state ---
  const [clozeIndex, setClozeIndex] = useState(0);
  const [clozeRecords, setClozeRecords] = useState<readonly ClozeQuestionRecord[]>([]);
  const [clozeSession, setClozeSession] = useState<ClozeSessionResult | null>(null);

  // --- Shared state ---
  const [phase, setPhase] = useState<Phase>('playing');
  const sessionStartRef = useRef(Date.now());
  const [totalTimeMs, setTotalTimeMs] = useState(0);

  const totalScore = useMemo(() => {
    if (type === 'grammar') return grammarRecords.reduce((sum, r) => sum + r.score, 0);
    if (type === 'vocabulary') return vocabRecords.reduce((sum, r) => sum + r.score, 0);
    if (type === 'cloze') return clozeRecords.reduce((sum, r) => sum + r.score, 0);
    return readingRecords.reduce((sum, r) => sum + r.score, 0);
  }, [type, grammarRecords, readingRecords, vocabRecords, clozeRecords]);

  const maxPossibleScore = useMemo(() => {
    if (type === 'grammar') return grammarRecords.reduce((sum, r) => sum + r.maxScore, 0);
    if (type === 'vocabulary') return vocabRecords.reduce((sum, r) => sum + r.maxScore, 0);
    if (type === 'cloze') return clozeRecords.reduce((sum, r) => sum + r.maxScore, 0);
    return readingRecords.reduce((sum, r) => sum + r.maxScore, 0);
  }, [type, grammarRecords, readingRecords, vocabRecords, clozeRecords]);

  // --- Grammar handlers ---

  const handleGrammarComplete = useCallback(
    (result: GrammarAnswerResult) => {
      if (type !== 'grammar' || !props.questions) return;

      const currentQ = props.questions[grammarIndex];
      if (!currentQ) return;

      const record: GrammarQuestionRecord = {
        questionIndex: grammarIndex,
        isCorrect: result.isCorrect,
        score: result.score,
        maxScore: result.maxScore,
        timeBonus: result.timeBonus,
      };

      const updatedRecords = [...grammarRecords, record];
      setGrammarRecords(updatedRecords);

      // Record for adaptive difficulty and stats
      const perfRecord: PerformanceRecord = {
        isCorrect: result.isCorrect,
        difficulty: currentQ.difficulty,
        timestamp: Date.now(),
        tags: currentQ.tags ?? [],
      };
      recordPerformance(perfRecord);
      const today = new Date().toISOString().split('T')[0]!;
      const learningEntry: LearningHistoryEntry = {
        date: today,
        type: 'grammar',
        correct: result.isCorrect,
        tags: currentQ.tags ?? [],
        difficulty: currentQ.difficulty,
        score: result.score,
      };
      recordLearning(learningEntry);

      // Play audio feedback
      playSfx(result.isCorrect ? SFX_KEYS.CORRECT : SFX_KEYS.INCORRECT);

      if (grammarIndex >= props.questions.length - 1) {
        const sessionResults = updatedRecords.map((r, i) => ({
          isCorrect: r.isCorrect,
          difficulty: props.questions[i]?.difficulty ?? 1,
        }));
        setGrammarSession(scoreGrammarSession(sessionResults));
        setTotalTimeMs(Date.now() - sessionStartRef.current);
        playSfx(SFX_KEYS.CHALLENGE_COMPLETE);
        setPhase('summary');
      } else {
        setGrammarIndex((prev) => prev + 1);
      }
    },
    [type, props, grammarIndex, grammarRecords, recordPerformance, recordLearning],
  );

  // --- Reading handler ---

  const handleReadingComplete = useCallback(
    (results: readonly ReadingAnswerResult[]) => {
      if (type !== 'reading' || !props.readingQuestions) return;

      const records: readonly ReadingQuestionRecord[] = results.map((r, i) => ({
        questionIndex: i,
        isCorrect: r.isCorrect,
        score: r.score,
        maxScore: r.maxScore,
      }));
      setReadingRecords(records);

      // Record each reading answer for adaptive difficulty and stats
      const today = new Date().toISOString().split('T')[0]!;
      for (const r of results) {
        const perfRecord: PerformanceRecord = {
          isCorrect: r.isCorrect,
          difficulty: 3,
          timestamp: Date.now(),
        };
        recordPerformance(perfRecord);
        recordLearning({
          date: today,
          type: 'reading',
          correct: r.isCorrect,
          tags: [],
          difficulty: 3,
          score: r.score,
        });
      }

      const sessionResults = results.map((r, i) => ({
        isCorrect: r.isCorrect,
        questionType: props.readingQuestions[i]?.questionType ?? 'detail',
      }));
      setReadingSession(scoreReadingSession(sessionResults));
      setTotalTimeMs(Date.now() - sessionStartRef.current);
      playSfx(SFX_KEYS.CHALLENGE_COMPLETE);
      setPhase('summary');
    },
    [type, props, recordPerformance, recordLearning],
  );

  // --- Vocabulary handler ---

  const handleVocabComplete = useCallback(
    (result: VocabAnswerResult) => {
      if (type !== 'vocabulary' || !props.vocabQuestions) return;

      const currentQ = props.vocabQuestions[vocabIndex];
      const record: VocabQuestionRecord = {
        questionIndex: vocabIndex,
        isCorrect: result.isCorrect,
        score: result.score,
        maxScore: result.maxScore,
        timeBonus: result.timeBonus,
      };

      const updatedRecords = [...vocabRecords, record];
      setVocabRecords(updatedRecords);

      // Record for adaptive difficulty and stats
      const perfRecord: PerformanceRecord = {
        isCorrect: result.isCorrect,
        difficulty: currentQ?.difficulty ?? 1,
        timestamp: Date.now(),
      };
      recordPerformance(perfRecord);
      const today = new Date().toISOString().split('T')[0]!;
      recordLearning({
        date: today,
        type: 'vocabulary',
        correct: result.isCorrect,
        tags: [],
        difficulty: currentQ?.difficulty ?? 1,
        score: result.score,
      });

      playSfx(result.isCorrect ? SFX_KEYS.CORRECT : SFX_KEYS.INCORRECT);

      if (vocabIndex >= props.vocabQuestions.length - 1) {
        const sessionResults = updatedRecords.map((r, i) => ({
          isCorrect: r.isCorrect,
          difficulty: props.vocabQuestions![i]?.difficulty ?? 1,
        }));
        setVocabSession(scoreVocabSession(sessionResults));
        setTotalTimeMs(Date.now() - sessionStartRef.current);
        playSfx(SFX_KEYS.CHALLENGE_COMPLETE);
        setPhase('summary');
      } else {
        setVocabIndex((prev) => prev + 1);
      }
    },
    [type, props, vocabIndex, vocabRecords, recordPerformance, recordLearning],
  );

  // --- Cloze handler ---

  const handleClozeComplete = useCallback(
    (result: ClozeAnswerResult) => {
      if (type !== 'cloze' || !props.clozeQuestions) return;

      const currentQ = props.clozeQuestions[clozeIndex];
      const record: ClozeQuestionRecord = {
        questionIndex: clozeIndex,
        isCorrect: result.isCorrect,
        score: result.score,
        maxScore: result.maxScore,
      };

      const updatedRecords = [...clozeRecords, record];
      setClozeRecords(updatedRecords);

      // Record for adaptive difficulty and stats
      const perfRecord: PerformanceRecord = {
        isCorrect: result.isCorrect,
        difficulty: currentQ?.difficulty ?? 1,
        timestamp: Date.now(),
        tags: currentQ?.tags ?? [],
      };
      recordPerformance(perfRecord);
      const today = new Date().toISOString().split('T')[0]!;
      recordLearning({
        date: today,
        type: 'cloze',
        correct: result.isCorrect,
        tags: currentQ?.tags ?? [],
        difficulty: currentQ?.difficulty ?? 1,
        score: result.score,
      });

      playSfx(result.isCorrect ? SFX_KEYS.CORRECT : SFX_KEYS.INCORRECT);

      if (clozeIndex >= props.clozeQuestions.length - 1) {
        const sessionResults = updatedRecords.map((r, i) => ({
          isCorrect: r.isCorrect,
          difficulty: props.clozeQuestions![i]?.difficulty ?? 1,
        }));
        setClozeSession(scoreClozeSession(sessionResults));
        setTotalTimeMs(Date.now() - sessionStartRef.current);
        playSfx(SFX_KEYS.CHALLENGE_COMPLETE);
        setPhase('summary');
      } else {
        setClozeIndex((prev) => prev + 1);
      }
    },
    [type, props, clozeIndex, clozeRecords, recordPerformance, recordLearning],
  );

  // --- Render helpers ---

  function formatTime(ms: number): string {
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    if (min === 0) return `${sec}s`;
    return `${min}m ${sec}s`;
  }

  // --- Playing phase ---

  if (phase === 'playing') {
    if (type === 'grammar' && props.questions) {
      const currentQuestion = props.questions[grammarIndex];
      if (!currentQuestion) return null;

      return (
        <div
          className="w-full h-full flex flex-col"
          style={{ backgroundColor: 'var(--color-academy-bg)' }}
        >
          {/* Top bar: progress */}
          <div
            className="flex items-center gap-3 px-6 py-3"
            style={{
              borderBottom: '1px solid var(--color-academy-secondary)',
            }}
          >
            <span
              className="text-sm font-semibold"
              style={{ color: 'var(--color-academy-primary)' }}
            >
              Grammar Quiz
            </span>
            <div className="flex-1 flex gap-1">
              {props.questions.map((_, i) => (
                <div
                  key={i}
                  className="h-1 flex-1 rounded-full"
                  style={{
                    backgroundColor:
                      i < grammarIndex
                        ? 'var(--color-academy-success)'
                        : i === grammarIndex
                          ? 'var(--color-academy-primary)'
                          : 'var(--color-academy-secondary)',
                  }}
                />
              ))}
            </div>
            <span
              className="text-xs"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              {grammarIndex + 1}/{props.questions.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto">
            <GrammarQuiz
              key={currentQuestion.id}
              question={currentQuestion}
              onComplete={handleGrammarComplete}
            />
          </div>
        </div>
      );
    }

    if (type === 'reading' && props.passage && props.readingQuestions) {
      return (
        <div
          className="w-full h-full flex flex-col"
          style={{ backgroundColor: 'var(--color-academy-bg)' }}
        >
          <div
            className="px-6 py-3"
            style={{
              borderBottom: '1px solid var(--color-academy-secondary)',
            }}
          >
            <span
              className="text-sm font-semibold"
              style={{ color: 'var(--color-academy-primary)' }}
            >
              Reading Comprehension
            </span>
          </div>
          <div className="flex-1 overflow-hidden">
            <ReadingChallenge
              passage={props.passage}
              questions={props.readingQuestions}
              onComplete={handleReadingComplete}
            />
          </div>
        </div>
      );
    }

    if (type === 'vocabulary' && props.vocabQuestions) {
      const currentQuestion = props.vocabQuestions[vocabIndex];
      if (!currentQuestion) return null;

      return (
        <div
          className="w-full h-full flex flex-col"
          style={{ backgroundColor: 'var(--color-academy-bg)' }}
        >
          <div
            className="flex items-center gap-3 px-6 py-3"
            style={{ borderBottom: '1px solid var(--color-academy-secondary)' }}
          >
            <span className="text-sm font-semibold" style={{ color: 'var(--color-academy-primary)' }}>
              Vocabulary Quiz
            </span>
            <div className="flex-1 flex gap-1">
              {props.vocabQuestions.map((_, i) => (
                <div
                  key={i}
                  className="h-1 flex-1 rounded-full"
                  style={{
                    backgroundColor:
                      i < vocabIndex
                        ? 'var(--color-academy-success)'
                        : i === vocabIndex
                          ? 'var(--color-academy-primary)'
                          : 'var(--color-academy-secondary)',
                  }}
                />
              ))}
            </div>
            <span className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
              {vocabIndex + 1}/{props.vocabQuestions.length}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto">
            <VocabularyQuiz
              key={currentQuestion.id}
              question={currentQuestion}
              onComplete={handleVocabComplete}
            />
          </div>
        </div>
      );
    }

    if (type === 'cloze' && props.clozeQuestions) {
      const currentQuestion = props.clozeQuestions[clozeIndex];
      if (!currentQuestion) return null;

      return (
        <div
          className="w-full h-full flex flex-col"
          style={{ backgroundColor: 'var(--color-academy-bg)' }}
        >
          <div
            className="flex items-center gap-3 px-6 py-3"
            style={{ borderBottom: '1px solid var(--color-academy-secondary)' }}
          >
            <span className="text-sm font-semibold" style={{ color: 'var(--color-academy-primary)' }}>
              Fill in the Blank
            </span>
            <div className="flex-1 flex gap-1">
              {props.clozeQuestions.map((_, i) => (
                <div
                  key={i}
                  className="h-1 flex-1 rounded-full"
                  style={{
                    backgroundColor:
                      i < clozeIndex
                        ? 'var(--color-academy-success)'
                        : i === clozeIndex
                          ? 'var(--color-academy-primary)'
                          : 'var(--color-academy-secondary)',
                  }}
                />
              ))}
            </div>
            <span className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
              {clozeIndex + 1}/{props.clozeQuestions.length}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ClozeQuiz
              key={currentQuestion.id}
              question={currentQuestion}
              onComplete={handleClozeComplete}
            />
          </div>
        </div>
      );
    }

    return null;
  }

  // --- Summary phase ---

  const records = type === 'grammar'
    ? grammarRecords
    : type === 'vocabulary'
      ? vocabRecords
      : type === 'cloze'
        ? clozeRecords
        : readingRecords;
  const session = type === 'grammar'
    ? grammarSession
    : type === 'vocabulary'
      ? vocabSession
      : type === 'cloze'
        ? clozeSession
        : readingSession;
  const percentage = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;

  return (
    <div
      className="w-full h-full flex flex-col overflow-y-auto"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <div className="flex-1 flex flex-col items-center px-6 py-8">
        {/* Header */}
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2
            className="text-2xl font-bold mb-2"
            style={{ color: 'var(--color-academy-primary)' }}
          >
            {type === 'grammar'
              ? 'Grammar Quiz'
              : type === 'vocabulary'
                ? 'Vocabulary Quiz'
                : type === 'cloze'
                  ? 'Fill in the Blank'
                  : 'Reading Challenge'} Complete
          </h2>
          <p className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
            Time: {formatTime(totalTimeMs)}
          </p>
        </motion.div>

        {/* Score circle */}
        <motion.div
          className="w-28 h-28 rounded-full flex items-center justify-center mb-6"
          style={{
            border: `4px solid ${percentage >= 80 ? 'var(--color-academy-success)' : percentage >= 60 ? 'var(--color-academy-warning, #f59e0b)' : 'var(--color-academy-error, #ef4444)'}`,
          }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
        >
          <div className="text-center">
            <div
              className="text-3xl font-bold"
              style={{ color: 'var(--color-academy-text)' }}
            >
              {percentage}%
            </div>
            <div
              className="text-xs"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              {totalScore}/{maxPossibleScore}
            </div>
          </div>
        </motion.div>

        {/* Session stats */}
        {session && (
          <motion.div
            className="flex gap-6 mb-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <div className="text-center">
              <div
                className="text-lg font-bold"
                style={{ color: 'var(--color-academy-success)' }}
              >
                {session.correct}
              </div>
              <div
                className="text-xs"
                style={{ color: 'var(--color-academy-muted)' }}
              >
                Correct
              </div>
            </div>
            <div className="text-center">
              <div
                className="text-lg font-bold"
                style={{ color: 'var(--color-academy-error, #ef4444)' }}
              >
                {session.total - session.correct}
              </div>
              <div
                className="text-xs"
                style={{ color: 'var(--color-academy-muted)' }}
              >
                Wrong
              </div>
            </div>
            <div className="text-center">
              <div
                className="text-lg font-bold"
                style={{ color: 'var(--color-academy-primary)' }}
              >
                +{totalScore}
              </div>
              <div
                className="text-xs"
                style={{ color: 'var(--color-academy-muted)' }}
              >
                XP
              </div>
            </div>
          </motion.div>
        )}

        {/* Per-question breakdown */}
        <div className="w-full max-w-md mb-8">
          <h3
            className="text-sm font-semibold mb-3"
            style={{ color: 'var(--color-academy-muted)' }}
          >
            Question Breakdown
          </h3>
          <div className="flex flex-col gap-2">
            {records.map((record, i) => (
              <motion.div
                key={record.questionIndex}
                className="flex items-center gap-3 px-4 py-2 rounded-lg"
                style={{ backgroundColor: 'var(--color-academy-surface)' }}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.05 }}
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{
                    backgroundColor: record.isCorrect
                      ? 'var(--color-academy-success)'
                      : 'var(--color-academy-error, #ef4444)',
                    color: '#fff',
                  }}
                >
                  {record.isCorrect ? '\u2713' : '\u2717'}
                </div>
                <span
                  className="flex-1 text-sm"
                  style={{ color: 'var(--color-academy-text)' }}
                >
                  Question {i + 1}
                </span>
                <span
                  className="text-sm font-semibold"
                  style={{ color: 'var(--color-academy-muted)' }}
                >
                  {record.score}/{record.maxScore}
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Continue button */}
        <motion.button
          className="px-8 py-3 rounded-lg font-semibold cursor-pointer"
          style={{
            backgroundColor: 'var(--color-academy-primary)',
            color: '#1a1a2e',
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          whileHover={{ scale: 1.05 }}
          onClick={onContinue}
        >
          Continue
        </motion.button>
      </div>
    </div>
  );
}
