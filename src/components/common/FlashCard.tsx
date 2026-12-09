/**
 * FlashCard — flip-to-reveal card for SRS vocabulary review.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { speak, isSupported } from '../../systems/audio/speechService';
import { playSfx } from '../../systems/audio/audioManager';
import { SFX_KEYS } from '../../systems/audio/audioKeys';

export interface FlashCardProps {
  readonly front: string;
  readonly back: string;
  readonly phonetic?: string;
  readonly partOfSpeech?: string;
  readonly examples?: readonly string[];
  readonly onRate: (grade: number) => void;
}

export function FlashCard({
  front,
  back,
  phonetic,
  partOfSpeech,
  examples,
  onRate,
}: FlashCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRated, setIsRated] = useState(false);
  const hasRatedRef = useRef(false);

  useEffect(() => {
    hasRatedRef.current = false;
    setIsRated(false);
    setIsFlipped(false);
  }, [front]);

  const flip = useCallback(() => {
    if (!isFlipped) {
      playSfx(SFX_KEYS.CARD_REVEAL);
    }
    setIsFlipped(true);
  }, [isFlipped]);

  const handleSpeak = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSpeaking || !isSupported()) return;
    setIsSpeaking(true);
    speak(front, 'en-US', 0.9)
      .then(() => setIsSpeaking(false))
      .catch(() => setIsSpeaking(false));
  }, [front, isSpeaking]);

  const handleRate = useCallback((grade: number) => {
    if (hasRatedRef.current) {
      return;
    }

    hasRatedRef.current = true;
    setIsRated(true);
    onRate(grade);
  }, [onRate]);

  const ratingButtons = [
    { grade: 0, label: 'Again', color: '#e74c3c' },
    { grade: 1, label: 'Hard', color: '#e67e22' },
    { grade: 3, label: 'Good', color: '#27ae60' },
    { grade: 5, label: 'Easy', color: '#2980b9' },
  ];

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-lg">
      <motion.div
        className="w-full min-h-[280px] rounded-xl p-6 cursor-pointer select-none"
        style={{
          backgroundColor: 'var(--color-academy-surface)',
          border: '1px solid rgba(226, 179, 64, 0.2)',
        }}
        onClick={flip}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') flip();
        }}
      >
        <div className="flex flex-col items-center justify-center min-h-[240px]">
          <div className="flex items-center gap-2">
            <div
              className="text-3xl font-bold"
              style={{ color: 'var(--color-academy-primary)' }}
            >
              {front}
            </div>
            {isSupported() && (
              <button
                onClick={handleSpeak}
                className="text-xl cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
                title="Pronounce"
                aria-label="Pronounce word"
              >
                {isSpeaking ? '🔊' : '🔈'}
              </button>
            )}
          </div>

          {!isFlipped && (
            <p className="text-sm mt-4" style={{ color: 'var(--color-academy-muted)' }}>
              Tap to reveal
            </p>
          )}

          {isFlipped && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 text-center"
            >
              {phonetic && (
                <p className="text-sm mb-1" style={{ color: 'var(--color-academy-muted)' }}>
                  {phonetic}
                </p>
              )}
              {partOfSpeech && (
                <p className="text-xs mb-2 italic" style={{ color: 'var(--color-academy-muted)' }}>
                  {partOfSpeech}
                </p>
              )}
              <p className="text-xl" style={{ color: 'var(--color-academy-text)' }}>
                {back}
              </p>
              {examples && examples.length > 0 && (
                <div className="mt-3 text-left">
                  {examples.slice(0, 2).map((ex, i) => (
                    <p
                      key={`example-${i}`}
                      className="text-sm italic mt-1"
                      style={{ color: 'var(--color-academy-muted)' }}
                    >
                      {ex}
                    </p>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </motion.div>

      {isFlipped && (
        <motion.div
          className="flex gap-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {ratingButtons.map(({ grade, label, color }) => (
            <button
              key={grade}
              className="px-4 py-2 rounded-lg font-medium cursor-pointer transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                backgroundColor: color,
                color: '#ffffff',
              }}
              disabled={isRated}
              onClick={() => handleRate(grade)}
            >
              {label}
            </button>
          ))}
        </motion.div>
      )}
    </div>
  );
}
