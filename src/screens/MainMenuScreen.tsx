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
import { resolveAssetUrl } from '../utils/resolveAssetUrl';
import { mainMenuChibiCompanions, mainMenuHeroAsset } from './mainMenuAssets';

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
  const heroImageUrl = resolveAssetUrl(mainMenuHeroAsset.src);
  const chibiCompanions = useMemo(() => mainMenuChibiCompanions.map((companion) => ({
    ...companion,
    asset: resolveAssetUrl(companion.src),
  })), []);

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
      className="w-full min-h-0 flex-1 overflow-y-auto px-4 py-6"
      data-testid="main-menu-scroll-region"
    >
      <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
        <section className="flex min-w-0 flex-col gap-4">
          <motion.div
            className="relative min-h-[220px] overflow-hidden rounded-lg"
            style={{
              backgroundColor: 'var(--color-academy-surface)',
              border: '1px solid rgba(226, 179, 64, 0.18)',
            }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <img
              src={heroImageUrl}
              alt={mainMenuHeroAsset.alt}
              className="h-full min-h-[220px] w-full object-cover"
              draggable={false}
            />
            <div
              className="absolute inset-x-0 bottom-0 px-5 py-4"
              style={{
                background: 'linear-gradient(180deg, rgba(26, 26, 46, 0) 0%, rgba(26, 26, 46, 0.92) 55%)',
              }}
            >
              <motion.h1
                className="text-3xl font-bold tracking-wide md:text-4xl"
                style={{ color: 'var(--color-academy-primary)' }}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                The Word Keeper&apos;s Chronicle
              </motion.h1>
              <motion.p
                className="text-sm md:text-base"
                style={{ color: 'var(--color-academy-muted)' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 }}
              >
                Academy of Linguistic Arts
              </motion.p>
            </div>
          </motion.div>

          <div className="grid grid-cols-5 gap-2" aria-label="Academy companions">
            {chibiCompanions.map((companion, index) => (
              <motion.div
                key={companion.id}
                className="min-w-0 rounded-lg p-1"
                style={{
                  backgroundColor: 'rgba(26, 26, 46, 0.36)',
                  border: '1px solid rgba(226, 179, 64, 0.12)',
                }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.04 }}
              >
                <img
                  src={companion.asset}
                  alt={`${companion.name} chibi companion`}
                  className="aspect-square w-full object-contain"
                  draggable={false}
                />
              </motion.div>
            ))}
          </div>

          {dailyQuests.length > 0 && (
            <div className="w-full">
              <DailyQuestList quests={dailyQuests} />
            </div>
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-4">
          <div className="w-full">
            <StreakBanner streakDays={streakDays} isNewDay={streakDays > 0} />
          </div>

          <div className="flex w-full flex-col gap-3">
            {menuItems.map(({ screen, label, sublabel }, index) => (
              <motion.button
                key={screen}
                className="px-5 py-4 rounded-lg text-left transition-colors cursor-pointer"
                style={{
                  backgroundColor: index === focusedIndex
                    ? 'var(--color-academy-secondary)'
                    : 'var(--color-academy-surface)',
                  borderLeft: `3px solid var(--color-academy-primary)`,
                  outline: index === focusedIndex ? '2px solid var(--color-academy-primary)' : 'none',
                }}
                initial={{ opacity: 0, x: 20 }}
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
        </section>
      </div>
    </div>
  );
}
