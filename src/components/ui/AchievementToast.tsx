/**
 * AchievementToast — Notification popup for newly unlocked achievements.
 */

import { useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAchievementStore } from '../../stores/achievementStore';
import { playSfx } from '../../systems/audio/audioManager';
import { SFX_KEYS } from '../../systems/audio/audioKeys';

const AUTO_DISMISS_MS = 4000;

export function AchievementToast() {
  const notificationQueue = useAchievementStore((s) => s.notificationQueue);
  const dismissNotification = useAchievementStore((s) => s.dismissNotification);
  const current = notificationQueue.length > 0 ? notificationQueue[0] : null;

  const handleDismiss = useCallback(() => {
    dismissNotification();
  }, [dismissNotification]);

  useEffect(() => {
    if (!current) return;
    playSfx(SFX_KEYS.ACHIEVEMENT_UNLOCK);
    const timer = setTimeout(handleDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [current, handleDismiss]);

  return (
    <AnimatePresence>
      {current && (
        <motion.div
          key={current.id}
          className="fixed top-4 right-4 z-[100] max-w-sm"
          initial={{ opacity: 0, x: 100, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 100, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        >
          <button
            className="w-full text-left rounded-xl p-4 cursor-pointer"
            style={{
              backgroundColor: 'var(--color-academy-surface)',
              border: '2px solid var(--color-academy-primary)',
              boxShadow: '0 4px 20px rgba(226, 179, 64, 0.3)',
            }}
            onClick={handleDismiss}
          >
            <div className="flex items-start gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-lg"
                style={{
                  backgroundColor: 'rgba(226, 179, 64, 0.15)',
                  color: 'var(--color-academy-primary)',
                }}
              >
                *
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className="text-xs font-medium uppercase tracking-wider mb-0.5"
                  style={{ color: 'var(--color-academy-primary)' }}
                >
                  Achievement Unlocked!
                </p>
                <p
                  className="text-sm font-bold truncate"
                  style={{ color: 'var(--color-academy-text)' }}
                >
                  {current.title}
                </p>
                <p
                  className="text-xs truncate"
                  style={{ color: 'var(--color-academy-muted)' }}
                >
                  {current.description}
                </p>
                <p
                  className="text-xs mt-1 font-semibold"
                  style={{ color: 'var(--color-academy-success)' }}
                >
                  +{current.xpReward} XP
                </p>
              </div>
            </div>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
