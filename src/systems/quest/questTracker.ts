import type { DailyQuest } from '../../types/game';

function normalizePositiveInteger(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? Math.max(1, Math.floor(value)) : fallback;
}

function normalizeNonNegativeInteger(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/**
 * Update quest progress by a given delta. Returns a new quest object.
 * If progress reaches or exceeds the target, the quest is marked as completed.
 *
 * @param quest - The quest to update
 * @param progressDelta - Amount of progress to add (must be >= 0)
 * @returns A new DailyQuest with updated progress and completed status
 */
export function updateQuestProgress(
  quest: DailyQuest,
  progressDelta: number,
): DailyQuest {
  if (!Number.isFinite(progressDelta) || progressDelta < 0) {
    return quest;
  }

  const target = normalizePositiveInteger(quest.target, 1);
  const currentProgress = Math.min(normalizeNonNegativeInteger(quest.progress), target);
  const newProgress = Math.min(currentProgress + progressDelta, target);
  const completed = newProgress >= target;

  return {
    ...quest,
    target,
    progress: newProgress,
    completed,
  };
}

/**
 * Count the number of completed quests in a list.
 *
 * @param quests - Array of quests to check
 * @returns Number of completed quests
 */
export function getCompletedCount(quests: readonly DailyQuest[]): number {
  return quests.filter((q) => q.completed).length;
}

/**
 * Check whether all quests in the list are completed.
 *
 * @param quests - Array of quests to check
 * @returns true if every quest is completed (or the list is empty)
 */
export function getAllCompleted(quests: readonly DailyQuest[]): boolean {
  return quests.length > 0 && quests.every((q) => q.completed);
}

/**
 * Sum of XP rewards for all completed quests.
 *
 * @param quests - Array of quests
 * @returns Total XP from completed quests only
 */
export function getTotalXpReward(quests: readonly DailyQuest[]): number {
  return quests
    .filter((q) => q.completed)
    .reduce((sum, q) => sum + normalizeNonNegativeInteger(q.xpReward), 0);
}

/**
 * Find a quest by its type.
 *
 * @param quests - Array of quests to search
 * @param type - The quest type to look for
 * @returns The matching quest, or undefined if not found
 */
export function getQuestByType(
  quests: readonly DailyQuest[],
  type: DailyQuest['type'],
): DailyQuest | undefined {
  return quests.find((q) => q.type === type);
}
