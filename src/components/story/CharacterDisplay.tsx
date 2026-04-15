/**
 * CharacterDisplay — shows character portrait/sprite in the visual novel.
 * Supports expression changes and enter/exit animations via Framer Motion.
 */

import { motion, AnimatePresence } from 'framer-motion';

export interface CharacterSlot {
  readonly characterId: string;
  readonly expression: string;
  readonly portraitUrl: string;
  readonly position: 'left' | 'center' | 'right';
  readonly isSpeaking: boolean;
}

export interface CharacterDisplayProps {
  readonly characters: readonly CharacterSlot[];
}

const positionStyles: Record<string, string> = {
  left: 'left-[10%]',
  center: 'left-1/2 -translate-x-1/2',
  right: 'right-[10%]',
};

export function CharacterDisplay({ characters }: CharacterDisplayProps) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <AnimatePresence>
        {characters.map((slot) => (
          <motion.div
            key={slot.characterId}
            className={`absolute bottom-0 ${positionStyles[slot.position] ?? positionStyles['center']}`}
            initial={{ opacity: 0, y: 40 }}
            animate={{
              opacity: slot.isSpeaking ? 1 : 0.6,
              y: 0,
              scale: slot.isSpeaking ? 1.02 : 1,
              filter: slot.isSpeaking ? 'brightness(1)' : 'brightness(0.7)',
            }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          >
            <img
              src={slot.portraitUrl}
              alt={slot.characterId}
              className="h-[70vh] object-contain drop-shadow-lg"
              draggable={false}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
