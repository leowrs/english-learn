/**
 * ChapterSelectScreen — chapter list with progress and unlock status.
 */

import { motion } from 'framer-motion';
import type { ChapterData } from '../types/story';
import type { SkillProfile } from '../types/game';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';

export interface ChapterSelectScreenProps {
  readonly chapters: readonly ChapterData[];
  readonly completedChapters: readonly string[];
  readonly skills: SkillProfile;
  readonly onSelectChapter: (chapter: ChapterData) => void;
  readonly activeStoryChapter?: ChapterData | null;
  readonly onContinueStory?: () => void;
  readonly onBack: () => void;
}

function isChapterUnlocked(
  chapter: ChapterData,
  skills: SkillProfile,
  completedChapters: readonly string[],
  allChapters: readonly ChapterData[],
): boolean {
  // First chapter is always unlocked
  if (chapter.number === 1) return true;

  // Previous chapter must be completed
  const prevChapter = allChapters.find((c) => c.number === chapter.number - 1);
  if (prevChapter && !completedChapters.includes(prevChapter.id)) return false;

  // Check skill requirements
  const required = chapter.requiredSkills;
  for (const [skill, level] of Object.entries(required)) {
    const playerSkill = skills[skill as keyof SkillProfile];
    if (playerSkill && playerSkill.level < (level ?? 0)) return false;
  }

  return true;
}

export function ChapterSelectScreen({
  chapters,
  completedChapters,
  skills,
  onSelectChapter,
  activeStoryChapter,
  onContinueStory,
  onBack,
}: ChapterSelectScreenProps) {
  const sortedChapters = [...chapters].sort((a, b) => a.number - b.number);

  return (
    <div
      className="w-full min-h-0 flex-1 flex flex-col items-center px-4 py-8 overflow-y-auto"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <motion.h2
        className="text-2xl font-bold mb-2"
        style={{ color: 'var(--color-academy-primary)' }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        Story Chapters
      </motion.h2>
      <motion.p
        className="text-sm mb-6"
        style={{ color: 'var(--color-academy-muted)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        Select a chapter to play
      </motion.p>

      <div className="flex flex-col gap-3 w-full max-w-md mb-6">
        {activeStoryChapter && onContinueStory && (
          <motion.button
            type="button"
            className="px-6 py-4 rounded-lg text-left cursor-pointer"
            style={{
              backgroundColor: 'var(--color-academy-surface)',
              borderLeft: '3px solid var(--color-academy-success)',
            }}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            whileHover={{ scale: 1.02 }}
            onClick={() => {
              playSfx(SFX_KEYS.BUTTON_CLICK);
              onContinueStory();
            }}
          >
            <div className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
              Continue Story
            </div>
            <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
              Resume Chapter {activeStoryChapter.number}: {activeStoryChapter.title}
            </div>
          </motion.button>
        )}
        {sortedChapters.map((chapter, index) => {
          const isCompleted = completedChapters.includes(chapter.id);
          const unlocked = isChapterUnlocked(chapter, skills, completedChapters, sortedChapters);

          return (
            <motion.button
              key={chapter.id}
              data-testid="chapter-card"
              data-chapter-id={chapter.id}
              className="px-6 py-4 rounded-lg text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--color-academy-surface)',
                borderLeft: `3px solid ${
                  isCompleted
                    ? 'var(--color-academy-success)'
                    : unlocked
                      ? 'var(--color-academy-primary)'
                      : 'var(--color-academy-muted)'
                }`,
              }}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
              whileHover={unlocked ? { scale: 1.02 } : undefined}
              onClick={() => {
                if (unlocked) {
                  playSfx(SFX_KEYS.BUTTON_CLICK);
                  onSelectChapter(chapter);
                }
              }}
              disabled={!unlocked}
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
                  Chapter {chapter.number}: {chapter.title}
                </span>
                {isCompleted && (
                  <span style={{ color: 'var(--color-academy-success)' }}>&#10003;</span>
                )}
                {!unlocked && (
                  <span style={{ color: 'var(--color-academy-muted)' }}>&#128274;</span>
                )}
              </div>
              <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
                {chapter.titleZh}
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--color-academy-muted)' }}>
                {chapter.nodes.length} nodes
                {isCompleted && ' — Completed'}
                {!unlocked && ' — Locked'}
              </div>
            </motion.button>
          );
        })}
      </div>

      <button
        className="px-6 py-2 rounded-lg cursor-pointer"
        style={{ backgroundColor: 'var(--color-academy-secondary)', color: 'var(--color-academy-text)' }}
        onClick={onBack}
      >
        Back to Menu
      </button>
    </div>
  );
}
