/**
 * MainMenuScreen — Main navigation hub.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { StreakBanner } from '../components/ui/StreakBanner';
import { DailyQuestList } from '../components/ui/DailyQuestList';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';
import type { DailyQuest } from '../types/game';

export type Screen = 'main-menu' | 'story' | 'challenge' | 'review' | 'profile' | 'settings' | 'chapter-select' | 'writing' | 'stats';

export interface MainMenuScreenProps {
  readonly onNavigate: (screen: Screen) => void;
  readonly streakDays: number;
  readonly dailyQuests: readonly DailyQuest[];
  readonly dueToday: number;
  readonly isLoading: boolean;
  readonly grammarCount: number;
  readonly readingCount: number;
  readonly vocabularyCount: number;
  readonly clozeCount: number;
  readonly writingCount: number;
  readonly listeningCount: number;
  readonly chapterCount: number;
}

export function MainMenuScreen({
  onNavigate,
  streakDays,
  dailyQuests,
  dueToday,
  isLoading,
  grammarCount,
  readingCount,
  vocabularyCount,
  clozeCount,
  writingCount,
  listeningCount,
  chapterCount,
}: MainMenuScreenProps) {
  const challengeSubLabel = isLoading
    ? 'Loading content...'
    : `${grammarCount} grammar, ${readingCount} reading, ${vocabularyCount} vocab, ${clozeCount} cloze, ${listeningCount} listening`;

  const menuItems = useMemo<ReadonlyArray<{ screen: Screen; label: string; sublabel: string }>>(() => [
    { screen: 'chapter-select', label: 'Story Chapters', sublabel: `${chapterCount} chapter${chapterCount !== 1 ? 's' : ''} available` },
    { screen: 'review', label: 'Morning Meditation', sublabel: dueToday > 0 ? `${dueToday} cards due` : 'All caught up!' },
    { screen: 'challenge', label: 'Challenge Arena', sublabel: challengeSubLabel },
    { screen: 'writing', label: 'Writing Workshop', sublabel: writingCount > 0 ? `${writingCount} exercises available` : 'Coming soon' },
    { screen: 'profile', label: 'Scholar Profile', sublabel: 'Skills & Progress' },
    { screen: 'stats', label: 'Learning Stats', sublabel: 'Charts & Insights' },
    { screen: 'settings', label: 'Settings', sublabel: 'Audio, Display, Data' },
  ], [dueToday, challengeSubLabel, chapterCount, writingCount]);

  const [focusedIndex, setFocusedIndex] = useState(-1);

  const handleMenuKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % menuItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => (prev <= 0 ? menuItems.length - 1 : prev - 1));
      } else if (e.key === 'Enter' && focusedIndex >= 0 && focusedIndex < menuItems.length) {
        e.preventDefault();
        const item = menuItems[focusedIndex];
        if (item) {
          playSfx(SFX_KEYS.BUTTON_CLICK);
          onNavigate(item.screen);
        }
      }
    },
    [menuItems, focusedIndex, onNavigate],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleMenuKeyDown);
    return () => window.removeEventListener('keydown', handleMenuKeyDown);
  }, [handleMenuKeyDown]);

  return (
    <div
      className="w-full min-h-0 flex-1 flex flex-col items-center px-4 py-8 overflow-y-auto"
      data-testid="main-menu-scroll-region"
    >
      <motion.h1
        className="text-4xl font-bold tracking-wide mb-1"
        style={{ color: 'var(--color-academy-primary)' }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        The Word Keeper&apos;s Chronicle
      </motion.h1>
      <motion.p
        className="text-lg mb-6"
        style={{ color: 'var(--color-academy-muted)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        Academy of Linguistic Arts
      </motion.p>

      <div className="w-full max-w-md mb-6">
        <StreakBanner streakDays={streakDays} isNewDay={streakDays > 0} />
      </div>

      <div className="flex flex-col gap-3 w-full max-w-md mb-6">
        {menuItems.map(({ screen, label, sublabel }, index) => (
          <motion.button
            key={screen}
            className="px-6 py-4 rounded-lg text-left transition-colors cursor-pointer"
            style={{
              backgroundColor: index === focusedIndex
                ? 'var(--color-academy-secondary)'
                : 'var(--color-academy-surface)',
              borderLeft: `3px solid var(--color-academy-primary)`,
              outline: index === focusedIndex ? '2px solid var(--color-academy-primary)' : 'none',
            }}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + index * 0.05 }}
            whileHover={{ scale: 1.02 }}
            onClick={() => {
              playSfx(SFX_KEYS.BUTTON_CLICK);
              onNavigate(screen);
            }}
          >
            <div className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
              {label}
            </div>
            <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
              {sublabel}
            </div>
          </motion.button>
        ))}
      </div>

      {dailyQuests.length > 0 && (
        <div className="w-full max-w-md">
          <DailyQuestList quests={dailyQuests} />
        </div>
      )}
    </div>
  );
}
