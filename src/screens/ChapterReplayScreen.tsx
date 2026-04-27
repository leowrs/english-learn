import { useCallback, useMemo } from 'react';
import type { ChapterData } from '../types/story';
import { isSupported, speak } from '../systems/audio/speechService';

export interface ChapterReplayScreenProps {
  readonly chapter: ChapterData;
  readonly onBack: () => void;
}

export function ChapterReplayScreen({ chapter, onBack }: ChapterReplayScreenProps) {
  const lines = useMemo(
    () => chapter.nodes
      .map((node) => node.text.trim())
      .filter((text) => text.length > 0),
    [chapter.nodes],
  );
  const speechSupported = isSupported();

  const handlePlayLine = useCallback((text: string) => {
    if (!speechSupported) {
      return;
    }

    void speak(text, 'en-US', 0.9).catch(() => undefined);
  }, [speechSupported]);

  return (
    <div
      className="w-full h-full overflow-y-auto"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <div className="max-w-2xl mx-auto px-4 py-6 flex flex-col gap-4">
        <button
          type="button"
          className="self-start px-3 py-1 rounded text-sm cursor-pointer"
          style={{
            backgroundColor: 'rgba(26, 26, 46, 0.8)',
            color: 'var(--color-academy-muted)',
            border: '1px solid rgba(100, 100, 100, 0.3)',
          }}
          onClick={onBack}
        >
          Back to Chapters
        </button>

        <section
          className="rounded-xl p-5"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.15)',
          }}
        >
          <p className="text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--color-academy-muted)' }}>
            Chapter {chapter.number}
          </p>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-academy-primary)' }}>
            Chapter Replay
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-academy-text)' }}>
            {chapter.title}
          </p>
        </section>

        <div className="flex flex-col gap-3">
          {lines.map((line, index) => (
            <article
              key={`${chapter.id}-${index}`}
              className="rounded-xl p-4 flex items-start gap-3"
              style={{
                backgroundColor: 'var(--color-academy-surface)',
                border: '1px solid rgba(226, 179, 64, 0.12)',
              }}
            >
              <button
                type="button"
                aria-label={`Play line ${index + 1}`}
                className="px-3 py-2 rounded-lg text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: 'var(--color-academy-primary)',
                  color: 'var(--color-academy-bg)',
                }}
                onClick={() => handlePlayLine(line)}
                disabled={!speechSupported}
              >
                Play
              </button>
              <p className="text-sm leading-relaxed flex-1" style={{ color: 'var(--color-academy-text)' }}>
                {line}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
