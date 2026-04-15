/**
 * Background — manages scene background images with smooth transitions.
 */

import { motion, AnimatePresence } from 'framer-motion';

export interface BackgroundProps {
  readonly imageUrl: string;
  readonly overlayOpacity?: number;
}

export function Background({ imageUrl, overlayOpacity = 0.3 }: BackgroundProps) {
  return (
    <div className="absolute inset-0">
      <AnimatePresence mode="wait">
        <motion.div
          key={imageUrl}
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${imageUrl})` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
        />
      </AnimatePresence>
      <div
        className="absolute inset-0"
        style={{ backgroundColor: `rgba(26, 26, 46, ${overlayOpacity})` }}
      />
    </div>
  );
}
