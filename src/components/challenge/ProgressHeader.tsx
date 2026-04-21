/**
 * ProgressHeader — reusable progress dots bar for challenge screens.
 * Displays challenge title, progress dots, and current/total counter.
 */

interface ProgressHeaderProps {
  readonly title: string;
  readonly total: number;
  readonly currentIndex: number;
  readonly onBack?: () => void;
}

export function ProgressHeader({ title, total, currentIndex, onBack }: ProgressHeaderProps) {
  return (
    <div
      className="flex items-center gap-3 px-6 py-3"
      style={{ borderBottom: '1px solid var(--color-academy-secondary)' }}
    >
      {onBack && (
        <button
          className="text-xs cursor-pointer px-3 py-1 rounded shrink-0"
          style={{
            backgroundColor: 'var(--color-academy-secondary)',
            color: 'var(--color-academy-text)',
          }}
          onClick={onBack}
        >
          Back to Menu
        </button>
      )}
      <span
        className="text-sm font-semibold"
        style={{ color: 'var(--color-academy-primary)' }}
      >
        {title}
      </span>
      <div className="flex-1 flex gap-1">
        {Array.from({ length: total }, (_, i) => (
          <div
            key={i}
            className="h-1 flex-1 rounded-full"
            style={{
              backgroundColor:
                i < currentIndex
                  ? 'var(--color-academy-success)'
                  : i === currentIndex
                    ? 'var(--color-academy-primary)'
                    : 'var(--color-academy-secondary)',
            }}
          />
        ))}
      </div>
      <span
        className="text-xs"
        style={{ color: 'var(--color-academy-muted)' }}
      >
        {currentIndex + 1}/{total}
      </span>
    </div>
  );
}
