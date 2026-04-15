import { motion } from 'framer-motion';

export interface StreakBannerProps {
  readonly streakDays: number;
  readonly isNewDay: boolean;
}

const MILESTONES = [7, 30, 100, 365];

function getMilestoneMessage(days: number): string | null {
  if (MILESTONES.includes(days)) {
    return days + '-day streak! Incredible dedication!';
  }
  return null;
}

export function StreakBanner({ streakDays, isNewDay }: StreakBannerProps) {
  const milestone = getMilestoneMessage(streakDays);

  if (streakDays === 0 && !isNewDay) {
    return null;
  }

  return (
    <motion.div
      className="flex items-center gap-3 px-4 py-3 rounded-lg"
      style={{
        backgroundColor: milestone
          ? 'rgba(226, 179, 64, 0.2)'
          : 'rgba(226, 179, 64, 0.1)',
        border: milestone
          ? '1px solid rgba(226, 179, 64, 0.5)'
          : '1px solid rgba(226, 179, 64, 0.15)',
      }}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <span className="text-2xl">
        {streakDays >= 100 ? String.fromCodePoint(0x1F525) : streakDays >= 7 ? String.fromCodePoint(0x2B50) : String.fromCodePoint(0x1F4AA)}
      </span>
      <div>
        <div className="font-bold" style={{ color: 'var(--color-academy-primary)' }}>
          {streakDays} Day{streakDays !== 1 ? 's' : ''} Streak
        </div>
        {milestone && (
          <div className="text-sm" style={{ color: 'var(--color-academy-text)' }}>
            {milestone}
          </div>
        )}
        {isNewDay && !milestone && (
          <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
            Keep it up! Check in daily to maintain your streak.
          </div>
        )}
      </div>
    </motion.div>
  );
}
