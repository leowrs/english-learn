/**
 * StatsScreen — Learning statistics dashboard.
 * Shows daily activity, accuracy by type, weak tags, and activity calendar.
 */

import { useMemo, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { usePlayerStore, type LearningHistoryEntry } from '../stores/playerStore';
import { BarChart, AccuracyBar, ActivityCalendar } from '../components/ui/StatsChart';
import { getLocalDateKey } from '../utils/localDate';
import { useCurrentLocalDateKey } from '../hooks/useCurrentLocalDateKey';

export interface StatsScreenProps {
  readonly onBack?: () => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring' as const, stiffness: 300, damping: 24 },
  },
};

type ChallengeType = LearningHistoryEntry['type'];

const TYPE_LABELS: Record<ChallengeType, string> = {
  grammar: 'Grammar',
  reading: 'Reading',
  vocabulary: 'Vocabulary',
  cloze: 'Cloze',
  writing: 'Writing',
  review: 'Review',
  listening: 'Listening',
};

function getWeekStart(): string {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return getLocalDateKey(d);
}

export function StatsScreen({ onBack }: StatsScreenProps) {
  const learningHistory = usePlayerStore((s) => s.learningHistory);

  const today = useCurrentLocalDateKey();
  const weekStart = getWeekStart();

  // Escape key to go back
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onBack) {
        onBack();
      }
    },
    [onBack],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Summary stats
  const summaryStats = useMemo(() => {
    const todayEntries = learningHistory.filter((e) => e.date === today);
    const weekEntries = learningHistory.filter((e) => e.date >= weekStart);
    const totalCorrect = learningHistory.filter((e) => e.correct).length;
    const totalAccuracy = learningHistory.length > 0 ? totalCorrect / learningHistory.length : 0;

    return {
      todayCount: todayEntries.length,
      weekCount: weekEntries.length,
      totalCount: learningHistory.length,
      todayCorrect: todayEntries.filter((e) => e.correct).length,
      totalAccuracy,
    };
  }, [learningHistory, today, weekStart]);

  // Per-type accuracy
  const typeAccuracy = useMemo(() => {
    const types: ChallengeType[] = ['grammar', 'reading', 'vocabulary', 'cloze', 'writing', 'review', 'listening'];
    return types.map((type) => {
      const entries = learningHistory.filter((e) => e.type === type);
      const correct = entries.filter((e) => e.correct).length;
      return {
        type,
        label: TYPE_LABELS[type],
        total: entries.length,
        correct,
        accuracy: entries.length > 0 ? correct / entries.length : 0,
      };
    }).filter((t) => t.total > 0);
  }, [learningHistory]);

  // Weak tags (bottom accuracy)
  const weakTags = useMemo(() => {
    const tagMap = new Map<string, { total: number; correct: number }>();
    for (const entry of learningHistory) {
      for (const tag of entry.tags) {
        const existing = tagMap.get(tag) ?? { total: 0, correct: 0 };
        tagMap.set(tag, {
          total: existing.total + 1,
          correct: existing.correct + (entry.correct ? 1 : 0),
        });
      }
    }
    return Array.from(tagMap.entries())
      .map(([tag, stats]) => ({
        tag,
        total: stats.total,
        correct: stats.correct,
        accuracy: stats.total > 0 ? stats.correct / stats.total : 0,
      }))
      .filter((t) => t.total >= 3)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 8);
  }, [learningHistory]);

  // Daily activity data for bar chart (last 7 days)
  const dailyBarData = useMemo(() => {
    const days: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateKey(d);
      const dayLabel = d.toLocaleDateString('en', { weekday: 'short' });
      const count = learningHistory.filter((e) => e.date === dateStr).length;
      days.push({ label: dayLabel, value: count });
    }
    return days;
  }, [learningHistory, today]);

  // Activity map for calendar heatmap
  const activityMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of learningHistory) {
      map.set(entry.date, (map.get(entry.date) ?? 0) + 1);
    }
    return map;
  }, [learningHistory]);

  return (
    <motion.div
      className="w-full h-full overflow-y-auto"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="max-w-lg mx-auto px-4 py-6 flex flex-col gap-5">

        {/* Back button */}
        {onBack && (
          <motion.button
            variants={itemVariants}
            className="self-start px-3 py-1 rounded text-sm cursor-pointer"
            style={{
              backgroundColor: 'rgba(26, 26, 46, 0.8)',
              color: 'var(--color-academy-muted)',
              border: '1px solid rgba(100, 100, 100, 0.3)',
            }}
            onClick={onBack}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Back
          </motion.button>
        )}

        {/* Title */}
        <motion.h1
          variants={itemVariants}
          className="text-2xl font-bold"
          style={{ color: 'var(--color-academy-primary)' }}
        >
          Learning Statistics
        </motion.h1>

        {/* Summary cards */}
        <motion.section
          variants={itemVariants}
          className="grid grid-cols-3 gap-3"
        >
          {[
            { label: 'Today', value: summaryStats.todayCount },
            { label: 'This Week', value: summaryStats.weekCount },
            { label: 'Total', value: summaryStats.totalCount },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl p-3 text-center"
              style={{
                backgroundColor: 'var(--color-academy-surface)',
                border: '1px solid rgba(226, 179, 64, 0.15)',
              }}
            >
              <p
                className="text-2xl font-bold"
                style={{ color: 'var(--color-academy-primary)' }}
              >
                {stat.value}
              </p>
              <p
                className="text-[10px] uppercase tracking-wider"
                style={{ color: 'var(--color-academy-muted)' }}
              >
                {stat.label}
              </p>
            </div>
          ))}
        </motion.section>

        {/* Overall accuracy */}
        <motion.section
          variants={itemVariants}
          className="rounded-xl p-4"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.15)',
          }}
        >
          <h2
            className="text-sm font-semibold mb-2"
            style={{ color: 'var(--color-academy-text)' }}
          >
            Overall Accuracy
          </h2>
          <div className="flex items-center gap-4">
            <div
              className="text-3xl font-bold"
              style={{ color: 'var(--color-academy-primary)' }}
            >
              {Math.round(summaryStats.totalAccuracy * 100)}%
            </div>
            <div className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
              {summaryStats.todayCorrect} correct today
            </div>
          </div>
        </motion.section>

        {/* Daily activity chart */}
        <motion.section
          variants={itemVariants}
          className="rounded-xl p-4"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.15)',
          }}
        >
          <h2
            className="text-sm font-semibold mb-3"
            style={{ color: 'var(--color-academy-text)' }}
          >
            Daily Activity (Last 7 Days)
          </h2>
          <BarChart data={dailyBarData} width={400} height={150} />
        </motion.section>

        {/* Accuracy by type */}
        {typeAccuracy.length > 0 && (
          <motion.section
            variants={itemVariants}
            className="rounded-xl p-4 flex flex-col gap-3"
            style={{
              backgroundColor: 'var(--color-academy-surface)',
              border: '1px solid rgba(226, 179, 64, 0.15)',
            }}
          >
            <h2
              className="text-sm font-semibold"
              style={{ color: 'var(--color-academy-text)' }}
            >
              Accuracy by Type
            </h2>
            {typeAccuracy.map((ta) => (
              <AccuracyBar
                key={ta.type}
                label={ta.label}
                accuracy={ta.accuracy}
                total={ta.total}
              />
            ))}
          </motion.section>
        )}

        {/* Weak tags */}
        {weakTags.length > 0 && (
          <motion.section
            variants={itemVariants}
            className="rounded-xl p-4 flex flex-col gap-3"
            style={{
              backgroundColor: 'var(--color-academy-surface)',
              border: '1px solid rgba(226, 179, 64, 0.15)',
            }}
          >
            <h2
              className="text-sm font-semibold"
              style={{ color: 'var(--color-academy-text)' }}
            >
              Weak Areas (Needs Practice)
            </h2>
            {weakTags.map((wt) => (
              <AccuracyBar
                key={wt.tag}
                label={wt.tag}
                accuracy={wt.accuracy}
                total={wt.total}
              />
            ))}
          </motion.section>
        )}

        {/* Activity calendar */}
        <motion.section
          variants={itemVariants}
          className="rounded-xl p-4"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.15)',
          }}
        >
          <h2
            className="text-sm font-semibold mb-3"
            style={{ color: 'var(--color-academy-text)' }}
          >
            Activity Calendar
          </h2>
          <ActivityCalendar activityMap={activityMap} weeks={12} todayKey={today} />
        </motion.section>

        {/* Empty state */}
        {learningHistory.length === 0 && (
          <motion.section
            variants={itemVariants}
            className="rounded-xl p-8 text-center"
            style={{
              backgroundColor: 'var(--color-academy-surface)',
              border: '1px solid rgba(226, 179, 64, 0.15)',
            }}
          >
            <div
              className="text-4xl mb-3"
              style={{ color: 'var(--color-academy-primary)' }}
            >
              {'\ud83d\udcda'}
            </div>
            <p
              className="text-lg font-semibold mb-2"
              style={{ color: 'var(--color-academy-text)' }}
            >
              No Data Yet
            </p>
            <p
              className="text-sm mb-4"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              Start your first challenge to see stats here! Try the Challenge Arena or Morning Meditation to begin tracking your progress.
            </p>
            {onBack && (
              <button
                className="px-5 py-2 rounded-lg text-sm font-medium cursor-pointer transition-transform hover:scale-105"
                style={{
                  backgroundColor: 'var(--color-academy-primary)',
                  color: '#1a1a2e',
                }}
                onClick={onBack}
              >
                Go to Main Menu
              </button>
            )}
          </motion.section>
        )}
      </div>
    </motion.div>
  );
}
