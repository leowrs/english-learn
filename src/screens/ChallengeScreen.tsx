/**
 * ChallengeScreen -- container screen for grammar, reading, vocabulary, and cloze challenges.
 * Manages question cycling, session scoring, and summary display.
 *
 * Delegates to:
 * - ProgressHeader for top progress bar
 * - ChallengeSummary for result display
 * - useChallengeFlow for shared challenge state management
 */

import { useState, useCallback, useRef } from 'react';
import { GrammarQuiz } from '../components/mini-games/grammar/GrammarQuiz';
import { ReadingChallenge } from '../components/mini-games/reading/ReadingChallenge';
import { VocabularyQuiz, type VocabQuizQuestion } from '../components/mini-games/vocabulary/VocabularyQuiz';
import { ClozeQuiz } from '../components/mini-games/cloze/ClozeQuiz';
import { ListeningQuiz } from '../components/mini-games/listening/ListeningQuiz';
import { ProgressHeader } from '../components/challenge/ProgressHeader';
import { ChallengeSummary } from '../components/challenge/ChallengeSummary';
import { useChallengeFlow } from '../hooks/useChallengeFlow';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';
import { usePlayerStore } from '../stores/playerStore';
import type { PerformanceRecord } from '../systems/adaptive/difficultyEngine';
import type { GrammarQuestion } from '../data/schemas/grammarSchema';
import type { ReadingPassage, ReadingQuestion } from '../data/schemas/readingSchema';
import type { ClozeQuestion } from '../data/schemas/clozeSchema';
import type { ListeningQuestion } from '../data/schemas/listeningSchema';
import { scoreGrammarSession, type GrammarAnswerResult } from '../systems/scoring/grammarScorer';
import { scoreReadingSession, type ReadingAnswerResult, type ReadingSessionResult } from '../systems/scoring/readingScorer';
import { scoreVocabSession, type VocabAnswerResult } from '../systems/scoring/vocabScorer';
import { scoreClozeSession, type ClozeAnswerResult } from '../systems/scoring/clozeScorer';
import { scoreListeningSession, type ListeningAnswerResult } from '../systems/scoring/listeningScorer';

// --- Prop types ---

interface GrammarChallengeData {
  readonly type: 'grammar';
  readonly questions: readonly GrammarQuestion[];
  readonly passage?: undefined;
  readonly readingQuestions?: undefined;
  readonly vocabQuestions?: undefined;
  readonly clozeQuestions?: undefined;
  readonly listeningQuestions?: undefined;
}

interface ReadingChallengeData {
  readonly type: 'reading';
  readonly passage: ReadingPassage;
  readonly readingQuestions: readonly ReadingQuestion[];
  readonly questions?: undefined;
  readonly vocabQuestions?: undefined;
  readonly clozeQuestions?: undefined;
  readonly listeningQuestions?: undefined;
}

interface VocabChallengeData {
  readonly type: 'vocabulary';
  readonly vocabQuestions: readonly VocabQuizQuestion[];
  readonly questions?: undefined;
  readonly passage?: undefined;
  readonly readingQuestions?: undefined;
  readonly clozeQuestions?: undefined;
  readonly listeningQuestions?: undefined;
}

interface ClozeChallengeData {
  readonly type: 'cloze';
  readonly clozeQuestions: readonly ClozeQuestion[];
  readonly questions?: undefined;
  readonly passage?: undefined;
  readonly readingQuestions?: undefined;
  readonly vocabQuestions?: undefined;
  readonly listeningQuestions?: undefined;
}

interface ListeningChallengeData {
  readonly type: 'listening';
  readonly listeningQuestions: readonly ListeningQuestion[];
  readonly questions?: undefined;
  readonly passage?: undefined;
  readonly readingQuestions?: undefined;
  readonly vocabQuestions?: undefined;
  readonly clozeQuestions?: undefined;
}

type ChallengeData = GrammarChallengeData | ReadingChallengeData | VocabChallengeData | ClozeChallengeData | ListeningChallengeData;

export type ChallengeScreenProps = ChallengeData & {
  readonly onContinue: () => void;
};

// --- Title map ---

const CHALLENGE_TITLES: Record<string, string> = {
  grammar: 'Grammar Quiz',
  reading: 'Reading Challenge',
  vocabulary: 'Vocabulary Quiz',
  cloze: 'Fill in the Blank',
  listening: 'Listening Comprehension',
};

// --- Sub-screens ---

function GrammarChallengeView({
  questions,
  onContinue,
}: {
  readonly questions: readonly GrammarQuestion[];
  readonly onContinue: () => void;
}) {
  const flow = useChallengeFlow(
    questions.length,
    'grammar',
    scoreGrammarSession,
  );

  const handleGrammarComplete = useCallback(
    (result: GrammarAnswerResult) => {
      const currentQ = questions[flow.currentIndex];
      if (!currentQ) return;
      flow.handleAnswer({
        isCorrect: result.isCorrect,
        score: result.score,
        maxScore: result.maxScore,
        difficulty: currentQ.difficulty,
        tags: currentQ.tags,
      });
    },
    [questions, flow],
  );

  if (flow.phase === 'summary') {
    return (
      <ChallengeSummary
        title={CHALLENGE_TITLES.grammar!}
        totalScore={flow.records.reduce((sum, r) => sum + r.score, 0)}
        maxPossibleScore={flow.records.reduce((sum, r) => sum + r.maxScore, 0)}
        totalTimeMs={flow.totalTimeMs}
        session={flow.session}
        records={flow.records}
        onContinue={onContinue}
      />
    );
  }

  const currentQuestion = questions[flow.currentIndex];
  if (!currentQuestion) return null;

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <ProgressHeader
        title={CHALLENGE_TITLES.grammar!}
        total={questions.length}
        currentIndex={flow.currentIndex}
      />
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

function ReadingChallengeView({
  passage,
  readingQuestions,
  onContinue,
}: {
  readonly passage: ReadingPassage;
  readonly readingQuestions: readonly ReadingQuestion[];
  readonly onContinue: () => void;
}) {
  const recordPerformance = usePlayerStore((s) => s.recordPerformance);
  const recordLearning = usePlayerStore((s) => s.recordLearning);
  const [readingRecords, setReadingRecords] = useState<readonly { readonly questionIndex: number; readonly isCorrect: boolean; readonly score: number; readonly maxScore: number }[]>([]);
  const [readingSession, setReadingSession] = useState<ReadingSessionResult | null>(null);
  const [phase, setPhase] = useState<'playing' | 'summary'>('playing');
  const [totalTimeMs, setTotalTimeMs] = useState(0);
  const sessionStartRef = useRef(Date.now());

  const handleReadingComplete = useCallback(
    (results: readonly ReadingAnswerResult[]) => {
      const records = results.map((r, i) => ({
        questionIndex: i,
        isCorrect: r.isCorrect,
        score: r.score,
        maxScore: r.maxScore,
      }));
      setReadingRecords(records);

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
        questionType: readingQuestions[i]?.questionType ?? 'detail',
      }));
      setReadingSession(scoreReadingSession(sessionResults));
      setTotalTimeMs(Date.now() - sessionStartRef.current);
      playSfx(SFX_KEYS.CHALLENGE_COMPLETE);
      setPhase('summary');
    },
    [readingQuestions, recordPerformance, recordLearning],
  );

  if (phase === 'summary') {
    return (
      <ChallengeSummary
        title={CHALLENGE_TITLES.reading!}
        totalScore={readingRecords.reduce((sum, r) => sum + r.score, 0)}
        maxPossibleScore={readingRecords.reduce((sum, r) => sum + r.maxScore, 0)}
        totalTimeMs={totalTimeMs}
        session={readingSession}
        records={readingRecords}
        onContinue={onContinue}
      />
    );
  }

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <div
        className="px-6 py-3"
        style={{ borderBottom: '1px solid var(--color-academy-secondary)' }}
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
          passage={passage}
          questions={readingQuestions}
          onComplete={handleReadingComplete}
        />
      </div>
    </div>
  );
}

function VocabChallengeView({
  vocabQuestions,
  onContinue,
}: {
  readonly vocabQuestions: readonly VocabQuizQuestion[];
  readonly onContinue: () => void;
}) {
  const flow = useChallengeFlow(
    vocabQuestions.length,
    'vocabulary',
    scoreVocabSession,
  );

  const handleVocabComplete = useCallback(
    (result: VocabAnswerResult) => {
      const currentQ = vocabQuestions[flow.currentIndex];
      flow.handleAnswer({
        isCorrect: result.isCorrect,
        score: result.score,
        maxScore: result.maxScore,
        difficulty: currentQ?.difficulty ?? 1,
      });
    },
    [vocabQuestions, flow],
  );

  if (flow.phase === 'summary') {
    return (
      <ChallengeSummary
        title={CHALLENGE_TITLES.vocabulary!}
        totalScore={flow.records.reduce((sum, r) => sum + r.score, 0)}
        maxPossibleScore={flow.records.reduce((sum, r) => sum + r.maxScore, 0)}
        totalTimeMs={flow.totalTimeMs}
        session={flow.session}
        records={flow.records}
        onContinue={onContinue}
      />
    );
  }

  const currentQuestion = vocabQuestions[flow.currentIndex];
  if (!currentQuestion) return null;

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <ProgressHeader
        title={CHALLENGE_TITLES.vocabulary!}
        total={vocabQuestions.length}
        currentIndex={flow.currentIndex}
      />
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

function ClozeChallengeView({
  clozeQuestions,
  onContinue,
}: {
  readonly clozeQuestions: readonly ClozeQuestion[];
  readonly onContinue: () => void;
}) {
  const flow = useChallengeFlow(
    clozeQuestions.length,
    'cloze',
    scoreClozeSession,
  );

  const handleClozeComplete = useCallback(
    (result: ClozeAnswerResult) => {
      const currentQ = clozeQuestions[flow.currentIndex];
      flow.handleAnswer({
        isCorrect: result.isCorrect,
        score: result.score,
        maxScore: result.maxScore,
        difficulty: currentQ?.difficulty ?? 1,
        tags: currentQ?.tags,
      });
    },
    [clozeQuestions, flow],
  );

  if (flow.phase === 'summary') {
    return (
      <ChallengeSummary
        title={CHALLENGE_TITLES.cloze!}
        totalScore={flow.records.reduce((sum, r) => sum + r.score, 0)}
        maxPossibleScore={flow.records.reduce((sum, r) => sum + r.maxScore, 0)}
        totalTimeMs={flow.totalTimeMs}
        session={flow.session}
        records={flow.records}
        onContinue={onContinue}
      />
    );
  }

  const currentQuestion = clozeQuestions[flow.currentIndex];
  if (!currentQuestion) return null;

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <ProgressHeader
        title={CHALLENGE_TITLES.cloze!}
        total={clozeQuestions.length}
        currentIndex={flow.currentIndex}
      />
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

function ListeningChallengeView({
  listeningQuestions,
  onContinue,
}: {
  readonly listeningQuestions: readonly ListeningQuestion[];
  readonly onContinue: () => void;
}) {
  const flow = useChallengeFlow(
    listeningQuestions.length,
    'listening',
    scoreListeningSession,
  );

  const handleListeningComplete = useCallback(
    (result: ListeningAnswerResult) => {
      const currentQ = listeningQuestions[flow.currentIndex];
      flow.handleAnswer({
        isCorrect: result.isCorrect,
        score: result.score,
        maxScore: result.maxScore,
        difficulty: currentQ?.difficulty ?? 1,
        tags: currentQ?.tags,
      });
    },
    [listeningQuestions, flow],
  );

  if (flow.phase === 'summary') {
    return (
      <ChallengeSummary
        title={CHALLENGE_TITLES.listening!}
        totalScore={flow.records.reduce((sum, r) => sum + r.score, 0)}
        maxPossibleScore={flow.records.reduce((sum, r) => sum + r.maxScore, 0)}
        totalTimeMs={flow.totalTimeMs}
        session={flow.session}
        records={flow.records}
        onContinue={onContinue}
      />
    );
  }

  const currentQuestion = listeningQuestions[flow.currentIndex];
  if (!currentQuestion) return null;

  return (
    <div
      className="w-full h-full flex flex-col"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <ProgressHeader
        title={CHALLENGE_TITLES.listening!}
        total={listeningQuestions.length}
        currentIndex={flow.currentIndex}
      />
      <div className="flex-1 overflow-y-auto">
        <ListeningQuiz
          key={currentQuestion.id}
          question={currentQuestion}
          onComplete={handleListeningComplete}
        />
      </div>
    </div>
  );
}

// --- Main Component ---

export function ChallengeScreen(props: ChallengeScreenProps) {
  const { type, onContinue } = props;

  if (type === 'grammar' && props.questions) {
    return <GrammarChallengeView questions={props.questions} onContinue={onContinue} />;
  }

  if (type === 'reading' && props.passage && props.readingQuestions) {
    return (
      <ReadingChallengeView
        passage={props.passage}
        readingQuestions={props.readingQuestions}
        onContinue={onContinue}
      />
    );
  }

  if (type === 'vocabulary' && props.vocabQuestions) {
    return <VocabChallengeView vocabQuestions={props.vocabQuestions} onContinue={onContinue} />;
  }

  if (type === 'cloze' && props.clozeQuestions) {
    return <ClozeChallengeView clozeQuestions={props.clozeQuestions} onContinue={onContinue} />;
  }

  if (type === 'listening' && props.listeningQuestions) {
    return <ListeningChallengeView listeningQuestions={props.listeningQuestions} onContinue={onContinue} />;
  }

  return null;
}
