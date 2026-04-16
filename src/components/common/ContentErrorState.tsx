/**
 * ContentErrorState — error display with retry option.
 */

export interface ContentErrorStateProps {
  readonly title?: string;
  readonly message: string;
  readonly onRetry?: () => void;
}

export function ContentErrorState({
  title = 'Error',
  message,
  onRetry,
}: ContentErrorStateProps) {
  return (
    <div
      className="flex-1 flex flex-col items-center justify-center gap-4 px-6 py-12"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
        style={{
          backgroundColor: 'var(--color-academy-surface)',
          color: 'var(--color-academy-danger)',
        }}
      >
        !
      </div>

      <h3
        className="text-lg font-semibold"
        style={{ color: 'var(--color-academy-text)' }}
      >
        {title}
      </h3>

      <p
        className="text-sm text-center max-w-md"
        style={{ color: 'var(--color-academy-muted)' }}
      >
        {message}
      </p>

      {onRetry && (
        <button
          className="mt-2 px-6 py-2 rounded-lg text-sm cursor-pointer"
          style={{
            backgroundColor: 'var(--color-academy-primary)',
            color: 'var(--color-academy-bg)',
          }}
          onClick={onRetry}
        >
          Try Again
        </button>
      )}
    </div>
  );
}
