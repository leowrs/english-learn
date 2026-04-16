/**
 * CharacterDisplay — shows character portrait/sprite in the visual novel.
 * Supports expression changes and enter/exit animations via Framer Motion.
 * Falls back to SVG portraits from registry when portraitUrl is empty.
 */

import { motion, AnimatePresence } from 'framer-motion';
import { getPortraitComponent } from '../../assets/portraits';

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

/** Color map for placeholder initials when no portrait exists */
const PLACEHOLDER_COLORS: Record<string, string> = {
  shenhe: '#e2b340',
  luyan: '#2ecc71',
  suwan: '#3498db',
  jibai: '#9b59b6',
  peizheng: '#e74c3c',
};

function CharacterPortrait({ slot }: { readonly slot: CharacterSlot }) {
  const hasImageUrl = slot.portraitUrl && slot.portraitUrl.length > 0;

  // Try SVG portrait registry first
  const portrait = getPortraitComponent(slot.characterId);
  if (portrait) {
    const PortraitComponent = portrait.component;
    return (
      <div className="h-[70vh] w-auto aspect-1/2">
        <PortraitComponent expression={slot.expression} />
      </div>
    );
  }

  // Fall back to image URL
  if (hasImageUrl) {
    return (
      <img
        src={slot.portraitUrl}
        alt={slot.characterId}
        className="h-[70vh] object-contain drop-shadow-lg"
        draggable={false}
      />
    );
  }

  // Colored placeholder with initial
  const color = PLACEHOLDER_COLORS[slot.characterId] ?? '#a0a0b0';
  const initial = slot.characterId.charAt(0).toUpperCase();

  return (
    <div
      className="h-[70vh] w-48 rounded-t-full flex items-center justify-center"
      style={{
        background: `linear-gradient(180deg, ${color}40 0%, ${color}20 100%)`,
        border: `2px solid ${color}60`,
      }}
    >
      <span className="text-6xl font-bold" style={{ color: `${color}80` }}>
        {initial}
      </span>
    </div>
  );
}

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
            <CharacterPortrait slot={slot} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
