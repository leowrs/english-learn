/**
 * ProfileScreen -- player profile page.
 * Shows player info, rank, XP progress, skill radar, individual skill bars,
 * and streak info with entrance animations.
 */

import { useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { usePlayerStore } from '../stores/playerStore';
import { useAchievementStore } from '../stores/achievementStore';
import { getAllAchievementsWithStatus } from '../systems/achievement/achievementChecker';
import { SkillRadar } from '../components/ui/SkillRadar';
import { getXpProgressInLevel } from '../systems/progression/xpCalculator';
import type { AcademyRank, SkillDimension, SkillState } from '../types/game';

/* ---------- Constants ---------- */

const RANK_DISPLAY: Readonly<Record<AcademyRank, { en: string; zh: string }>> = {
  novice: { en: 'Novice', zh: '\u65b0\u624b' },
  apprentice: { en: 'Apprentice', zh: '\u5b66\u5f92' },
  scholar: { en: 'Scholar', zh: '\u5b66\u8005' },
  adept: { en: 'Adept', zh: '\u8fbe\u4eba' },
  master: { en: 'Master', zh: '\u5927\u5e08' },
  wordKeeper: { en: 'Word Keeper', zh: '\u8bcd\u8bed\u5b88\u62a4\u8005' },
};

const SKILL_META: readonly {
  key: SkillDimension;
  label: string;
  color: string;
}[] = [
  { key: 'hearing', label: 'Hearing', color: '#53a8b6' },
  { key: 'reading', label: 'Reading', color: '#e2b340' },
  { key: 'grammar', label: 'Grammar', color: '#7c6de5' },
  { key: 'lexicon', label: 'Lexicon', color: '#2ecc71' },
  { key: 'expression', label: 'Expression', color: '#e07c4f' },
  { key: 'synthesis', label: 'Synthesis', color: '#e74c8b' },
] as const;

/* ---------- Animation variants ---------- */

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

/* ---------- Sub-components ---------- */

function XpProgressBar({
  current,
  max,
  color,
  height = 10,
}: {
  readonly current: number;
  readonly max: number;
  readonly color: string;
  readonly height?: number;
}) {
  const ratio = max > 0 ? Math.min(current / max, 1) : 0;
  const widthPercent = String(ratio * 100) + '%';
  return (
    <div
      className="w-full rounded-full overflow-hidden"
      style={{ height, backgroundColor: 'rgba(15, 52, 96, 0.6)' }}
    >
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: 0 }}
        animate={{ width: widthPercent }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
    </div>
  );
}

function SkillBar({
  label,
  skill,
  color,
}: {
  readonly label: string;
  readonly skill: SkillState;
  readonly color: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className="w-24 text-xs font-medium shrink-0"
        style={{ color: '#a0a0b0' }}
      >
        {label}
      </span>
      <span
        className="text-xs font-bold w-8 text-center shrink-0"
        style={{ color }}
      >
        Lv.{skill.level}
      </span>
      <div className="flex-1">
        <XpProgressBar current={skill.xp} max={skill.maxXp} color={color} height={6} />
      </div>
      <span
        className="text-[10px] w-16 text-right shrink-0"
        style={{ color: '#a0a0b0' }}
      >
        {skill.xp}/{skill.maxXp}
      </span>
    </div>
  );
}

/* ---------- ProfileScreen ---------- */

export interface ProfileScreenProps {
  readonly onBack?: () => void;
}

export function ProfileScreen({ onBack }: ProfileScreenProps) {
  const profile = usePlayerStore((s) => s.profile);
  const skills = usePlayerStore((s) => s.skills);
  const rank = usePlayerStore((s) => s.rank);
  const unlockedIds = useAchievementStore((s) => s.unlockedIds);
  const achievements = getAllAchievementsWithStatus(unlockedIds);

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

  const rankInfo = RANK_DISPLAY[rank];
  const levelProgress = getXpProgressInLevel(profile.totalXp);
  const levelXp = levelProgress.currentLevelXp;
  const nextLevelXp = levelProgress.neededForNext;
  const streakLabel = profile.streakDays === 1
    ? '1 Day Streak'
    : String(profile.streakDays) + ' Day Streak';

  return (
    <motion.div
      className="w-full h-full overflow-y-auto"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="max-w-lg mx-auto px-4 py-6 flex flex-col gap-5">

        {/* -- Header with back button -- */}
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

        {/* -- Player info card -- */}
        <motion.section
          variants={itemVariants}
          className="rounded-xl p-5"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.15)',
          }}
        >
          {/* Name and rank */}
          <div className="flex items-center justify-between mb-1">
            <h1
              className="text-2xl font-bold tracking-wide"
              style={{ color: 'var(--color-academy-text)' }}
            >
              {profile.name}
            </h1>
            <span
              className="text-xs font-medium px-2.5 py-1 rounded-full"
              style={{
                backgroundColor: 'rgba(226, 179, 64, 0.15)',
                color: 'var(--color-academy-primary)',
                border: '1px solid rgba(226, 179, 64, 0.3)',
              }}
            >
              {rankInfo.en} / {rankInfo.zh}
            </span>
          </div>

          {/* Level */}
          <p
            className="text-sm mb-3"
            style={{ color: 'var(--color-academy-muted)' }}
          >
            Level {profile.level}
          </p>

          {/* XP bar */}
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-medium shrink-0"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              XP
            </span>
            <div className="flex-1">
              <XpProgressBar
                current={levelXp}
                max={nextLevelXp}
                color="var(--color-academy-primary)"
              />
            </div>
            <span
              className="text-xs shrink-0"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              {levelXp} / {nextLevelXp}
            </span>
          </div>
        </motion.section>

        {/* -- Streak display -- */}
        <motion.section
          variants={itemVariants}
          className="rounded-xl p-4 flex items-center gap-4"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.15)',
          }}
        >
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold shrink-0"
            style={{
              backgroundColor: 'rgba(226, 179, 64, 0.12)',
              color: 'var(--color-academy-primary)',
              border: '2px solid rgba(226, 179, 64, 0.3)',
            }}
          >
            {profile.streakDays}
          </div>
          <div>
            <p
              className="text-sm font-semibold"
              style={{ color: 'var(--color-academy-text)' }}
            >
              {streakLabel}
            </p>
            <p
              className="text-xs"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              {profile.streakDays > 0
                ? 'Keep it going! Consistency is key.'
                : 'Start learning today to build your streak!'}
            </p>
          </div>
        </motion.section>

        {/* -- Skill radar chart -- */}
        <motion.section
          variants={itemVariants}
          className="rounded-xl p-4 flex flex-col items-center"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.15)',
          }}
        >
          <h2
            className="text-sm font-semibold mb-2 self-start"
            style={{ color: 'var(--color-academy-text)' }}
          >
            Skill Overview
          </h2>
          <SkillRadar skills={skills} maxLevel={10} size={280} />
        </motion.section>

        {/* -- Individual skill bars -- */}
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
            Skill Details
          </h2>
          {SKILL_META.map((meta) => (
            <SkillBar
              key={meta.key}
              label={meta.label}
              skill={skills[meta.key]}
              color={meta.color}
            />
          ))}
        </motion.section>

        {/* -- Achievements -- */}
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
            Achievements ({unlockedIds.length}/{achievements.length})
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {achievements.map(({ def, unlocked }) => (
              <div
                key={def.id}
                className="rounded-lg p-2.5"
                style={{
                  backgroundColor: unlocked
                    ? 'rgba(226, 179, 64, 0.1)'
                    : 'rgba(15, 52, 96, 0.3)',
                  border: unlocked
                    ? '1px solid rgba(226, 179, 64, 0.3)'
                    : '1px solid rgba(100, 100, 100, 0.2)',
                  opacity: unlocked ? 1 : 0.5,
                }}
              >
                <p
                  className="text-xs font-semibold truncate"
                  style={{ color: unlocked ? 'var(--color-academy-primary)' : 'var(--color-academy-muted)' }}
                >
                  {def.title}
                </p>
                <p
                  className="text-[10px] truncate"
                  style={{ color: 'var(--color-academy-muted)' }}
                >
                  {def.description}
                </p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* -- Footer stats -- */}
        <motion.section
          variants={itemVariants}
          className="rounded-xl p-4 flex justify-around"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.15)',
          }}
        >
          <div className="text-center">
            <p
              className="text-lg font-bold"
              style={{ color: 'var(--color-academy-primary)' }}
            >
              {profile.totalXp.toLocaleString()}
            </p>
            <p
              className="text-[10px] uppercase tracking-wider"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              Total XP
            </p>
          </div>
          <div className="text-center">
            <p
              className="text-lg font-bold"
              style={{ color: 'var(--color-academy-primary)' }}
            >
              {profile.level}
            </p>
            <p
              className="text-[10px] uppercase tracking-wider"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              Level
            </p>
          </div>
          <div className="text-center">
            <p
              className="text-lg font-bold"
              style={{ color: 'var(--color-academy-primary)' }}
            >
              {profile.streakDays}
            </p>
            <p
              className="text-[10px] uppercase tracking-wider"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              Streak
            </p>
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}
