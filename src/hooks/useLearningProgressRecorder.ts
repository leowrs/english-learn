import { useCallback, useMemo } from 'react';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';
import {
  awardLearningRewards as awardLearningRewardsWithDeps,
  recordLearningProgress as recordLearningProgressWithDeps,
  type LearningProgressInput,
  type LearningProgressResult,
  type LearningRewardInput,
  type LearningRewardResult,
} from '../systems/learning/learningProgress';
import { usePlayerStore } from '../stores/playerStore';
import { useQuestStore } from '../stores/questStore';

export interface UseLearningProgressRecorderOptions {
  readonly enableQuestProgress?: boolean;
}

export interface UseLearningProgressRecorderResult {
  readonly recordLearningProgress: (input: LearningProgressInput) => LearningProgressResult;
  readonly awardLearningRewards: (input: LearningRewardInput) => LearningRewardResult;
}

export function useLearningProgressRecorder(
  options: UseLearningProgressRecorderOptions = {},
): UseLearningProgressRecorderResult {
  const enableQuestProgress = options.enableQuestProgress ?? true;
  const recordPerformance = usePlayerStore((s) => s.recordPerformance);
  const recordLearning = usePlayerStore((s) => s.recordLearning);
  const addXp = usePlayerStore((s) => s.addXp);
  const addSkillXp = usePlayerStore((s) => s.addSkillXp);
  const progressQuestByType = useQuestStore((s) => s.progressQuestByType);

  const deps = useMemo(() => ({
    recordPerformance,
    recordLearning,
    addXp,
    addSkillXp,
    progressQuestByType: enableQuestProgress ? progressQuestByType : () => 0,
    playQuestReward: () => playSfx(SFX_KEYS.QUEST_REWARD),
  }), [
    addSkillXp,
    addXp,
    enableQuestProgress,
    progressQuestByType,
    recordLearning,
    recordPerformance,
  ]);

  const recordLearningProgress = useCallback(
    (input: LearningProgressInput) => recordLearningProgressWithDeps(input, deps),
    [deps],
  );

  const awardLearningRewards = useCallback(
    (input: LearningRewardInput) => awardLearningRewardsWithDeps(input, deps),
    [deps],
  );

  return useMemo(() => ({
    recordLearningProgress,
    awardLearningRewards,
  }), [awardLearningRewards, recordLearningProgress]);
}
