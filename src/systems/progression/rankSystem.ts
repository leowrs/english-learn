/**
 * Academy rank system for the Word Keeper's Chronicle.
 * Pure functions mapping player levels to narrative ranks.
 */

import type { AcademyRank } from '../../types/game';
import { RANK_THRESHOLDS } from '../../types/game';

/** Ordered list of ranks from lowest to highest. */
const RANK_ORDER: readonly AcademyRank[] = [
  'novice',
  'apprentice',
  'scholar',
  'adept',
  'master',
  'wordKeeper',
] as const;

/** Display names for each rank in English and Chinese. */
const RANK_DISPLAY_NAMES: Readonly<
  Record<AcademyRank, { readonly en: string; readonly zh: string }>
> = {
  novice: { en: 'Novice', zh: '见习生' },
  apprentice: { en: 'Apprentice', zh: '学徒' },
  scholar: { en: 'Scholar', zh: '学者' },
  adept: { en: 'Adept', zh: '行家' },
  master: { en: 'Master', zh: '大师' },
  wordKeeper: { en: 'Word Keeper', zh: '词语守护者' },
} as const;

function normalizePlayerLevel(playerLevel: number): number {
  return Number.isFinite(playerLevel) && playerLevel > 0 ? Math.floor(playerLevel) : 1;
}

/**
 * Determine the academy rank for a given player level.
 * Finds the highest rank whose threshold is <= playerLevel.
 */
export function calculateRank(playerLevel: number): AcademyRank {
  const normalizedPlayerLevel = normalizePlayerLevel(playerLevel);
  const reversed = [...RANK_ORDER].reverse();

  for (const rank of reversed) {
    if (normalizedPlayerLevel >= RANK_THRESHOLDS[rank]) {
      return rank;
    }
  }

  return 'novice';
}

/**
 * Get the display name for a rank in English and Chinese.
 */
export function getRankDisplayName(
  rank: AcademyRank,
): { readonly en: string; readonly zh: string } {
  return RANK_DISPLAY_NAMES[rank];
}

/**
 * Get the next rank after the current one, or null if already at max rank.
 */
export function getNextRank(
  currentRank: AcademyRank,
): AcademyRank | null {
  const currentIndex = RANK_ORDER.indexOf(currentRank);

  if (currentIndex === -1 || currentIndex >= RANK_ORDER.length - 1) {
    return null;
  }

  return RANK_ORDER[currentIndex + 1] ?? null;
}

/**
 * Check whether a level change triggers a rank change.
 */
export function isRankUp(
  oldLevel: number,
  newLevel: number,
): boolean {
  return calculateRank(oldLevel) !== calculateRank(newLevel);
}
