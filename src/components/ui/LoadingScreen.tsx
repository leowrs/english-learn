/**
 * LoadingScreen — displayed while content is loading.
 */

import { motion } from 'framer-motion';

export interface LoadingScreenProps {
  readonly message?: string;
}

export function LoadingScreen({ message = 'Loading...' }: LoadingScreenProps) {
  return (
    <div
      className="flex-1 flex flex-col items-center justify-center gap-6"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <motion.div
        className="w-16 h-16 rounded-full border-4"
        style={{
          borderColor: 'var(--color-academy-surface)',
          borderTopColor: 'var(--color-academy-primary)',
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      />

      <motion.h2
        className="text-xl font-semibold"
        style={{ color: 'var(--color-academy-primary)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        The Word Keeper&apos;s Chronicle
      </motion.h2>

      <motion.p
        className="text-sm"
        style={{ color: 'var(--color-academy-muted)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        {message}
      </motion.p>
    </div>
  );
}
