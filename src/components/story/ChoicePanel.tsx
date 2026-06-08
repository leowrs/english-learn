/**
 * ChoicePanel — displays branching dialogue options for the player.
 * Supports skill-gated choices with visual indicators and keyboard navigation (1-4).
 */

import { useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import type { DialogueChoice } from '../../types/story';
import type { SkillProfile } from '../../types/game';
import { isChoiceAvailable } from '../../systems/dialogue/dialogueEngine';
import { playSfx } from '../../systems/audio/audioManager';
import { SFX_KEYS } from '../../systems/audio/audioKeys';

export interface ChoicePanelProps {
  readonly choices: readonly DialogueChoice[];
  readonly skills: SkillProfile;
  readonly onChoose: (index: number) => void;
}

export function ChoicePanel({ choices, skills, onChoose }: ChoicePanelProps) {
  const choose = useCallback(
    (index: number) => {
      const choice = choices[index];
      if (!choice || !isChoiceAvailable(choice, skills)) return;

      playSfx(SFX_KEYS.CHOICE_SELECT);
      onChoose(index);
    },
    [choices, skills, onChoose],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= choices.length) {
        choose(num - 1);
      }
    },
    [choices.length, choose],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
  return (
    <div
      className="absolute bottom-0 left-0 right-0 mx-auto max-w-2xl px-4 pb-6"
      data-testid="choice-panel"
    >
      <div className="flex flex-col gap-2">
        {choices.map((choice, index) => {
          const available = isChoiceAvailable(choice, skills);
          const hasRequirement = choice.requiredSkill !== undefined;

          return (
            <motion.button
              key={`choice-${choice.nextNodeId}`}
              data-testid="choice-option"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1, duration: 0.3 }}
              className={`w-full px-5 py-3 rounded-lg text-left transition-colors duration-200 ${
                available
                  ? 'cursor-pointer hover:scale-[1.02]'
                  : 'cursor-not-allowed opacity-60'
              }`}
              style={{
                backgroundColor: available
                  ? 'rgba(26, 26, 46, 0.9)'
                  : 'rgba(26, 26, 46, 0.5)',
                border: available
                  ? hasRequirement
                    ? '1px solid rgba(226, 179, 64, 0.6)'
                    : '1px solid rgba(226, 179, 64, 0.3)'
                  : '1px solid rgba(100, 100, 100, 0.3)',
              }}
              onClick={() => choose(index)}
              disabled={!available}
            >
              <div className="flex items-center justify-between">
                <span
                  style={{
                    color: available
                      ? hasRequirement
                        ? 'var(--color-academy-primary)'
                        : 'var(--color-academy-text)'
                      : 'var(--color-academy-muted)',
                  }}
                >
                  <span className="text-xs opacity-50 mr-2">[{index + 1}]</span>
                  {choice.text}
                </span>
                {hasRequirement && !available && (
                  <span
                    className="text-xs ml-2 shrink-0"
                    style={{ color: 'var(--color-academy-accent)' }}
                  >
                    {choice.requiredSkill} Lv.{choice.requiredLevel}
                  </span>
                )}
                {hasRequirement && available && (
                  <span
                    className="text-xs ml-2 shrink-0"
                    style={{ color: 'var(--color-academy-primary)' }}
                  >
                    [Unlocked]
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
