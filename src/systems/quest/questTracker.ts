import type { DailyQuest } from '../../types/game';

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

  const newProgress = Math.min(quest.progress + progressDelta, quest.target);
  const completed = newProgress >= quest.target;

  return {
    ...quest,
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
    .reduce((sum, q) => sum + q.xpReward, 0);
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
