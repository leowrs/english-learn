/**
 * DialogueBox — the core visual novel text display component.
 * Shows character name, typewriter text effect, and click-to-advance.
 */

import { useCallback, useEffect } from 'react';
import { useTypewriter } from '../../hooks/useTypewriter';

export interface DialogueBoxProps {
  readonly characterName?: string;
  readonly text: string;
  readonly textSpeed?: number;
  readonly onTextComplete?: () => void;
  readonly onAdvance: () => void;
  readonly isLastNode?: boolean;
}

export function DialogueBox({
  characterName,
  text,
  textSpeed = 30,
  onTextComplete,
  onAdvance,
  isLastNode = false,
}: DialogueBoxProps) {
  const { displayedText, isComplete, skip } = useTypewriter({
    text,
    speed: textSpeed,
    onComplete: onTextComplete,
  });

  const handleClick = useCallback(() => {
    if (!isComplete) {
      skip();
    } else {
      onAdvance();
    }
  }, [isComplete, onAdvance, skip]);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) {
        return;
      }
      if (
        event.target instanceof HTMLElement
        && event.target.closest('button, input, textarea, select, a')
      ) {
        return;
      }

      event.preventDefault();
      handleClick();
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [handleClick]);

  return (
    <div
      data-testid="dialogue-box"
      className="absolute bottom-0 left-0 right-0 mx-auto max-w-4xl px-4 pb-4"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          e.stopPropagation();
          handleClick();
        }
      }}
    >
      <div
        className="rounded-xl px-6 py-4 backdrop-blur-sm cursor-pointer select-none"
        style={{
          backgroundColor: 'rgba(26, 26, 46, 0.92)',
          border: '1px solid rgba(226, 179, 64, 0.3)',
        }}
      >
        {characterName && (
          <div
            className="text-sm font-bold mb-2 tracking-wider uppercase"
            style={{ color: 'var(--color-academy-primary)' }}
          >
            {characterName}
          </div>
        )}
        <div
          className="text-lg leading-relaxed min-h-[3.5rem]"
          style={{ color: 'var(--color-academy-text)' }}
          aria-live="polite"
        >
          {displayedText}
          {!isComplete && (
            <span className="animate-pulse ml-0.5" style={{ color: 'var(--color-academy-primary)' }}>
              |
            </span>
          )}
        </div>
        {isComplete && (
          <div className="flex justify-end mt-2">
            <span
              className="text-xs animate-bounce"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              {isLastNode ? 'End' : 'Click to continue...'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
