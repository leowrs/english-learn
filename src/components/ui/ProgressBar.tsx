import { motion } from 'framer-motion';

export interface ProgressBarProps {
  readonly current: number;
  readonly max: number;
  readonly label?: string;
  readonly showText?: boolean;
  readonly color?: string;
  readonly height?: number;
}

export function ProgressBar({
  current,
  max,
  label,
  showText = true,
  color = '#e2b340',
  height = 8,
}: ProgressBarProps) {
  const percentage = max > 0 ? Math.min((current / max) * 100, 100) : 0;

  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between mb-1">
          <span className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
            {label}
          </span>
          {showText && (
            <span className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
              {current} / {max}
            </span>
          )}
        </div>
      )}
      <div
        className="w-full rounded-full overflow-hidden"
        style={{
          height: height + 'px',
          backgroundColor: 'rgba(226, 179, 64, 0.15)',
        }}
      >
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: percentage + '%' }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}
