/**
 * Background — manages scene background images with smooth transitions.
 * Supports generated art, programmatic registry backgrounds, and raw URLs.
 */

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getBackgroundAssetUrl, getBackgroundComponent } from '../../assets/backgrounds';
import { resolveAssetUrl } from '../../utils/resolveAssetUrl';

export interface BackgroundProps {
  readonly imageUrl: string;
  readonly overlayOpacity?: number;
}

export function Background({ imageUrl, overlayOpacity = 0.3 }: BackgroundProps) {
  const generatedAssetUrl = getBackgroundAssetUrl(imageUrl);
  const RegisteredComponent = getBackgroundComponent(imageUrl);
  const rawImageUrl = useMemo(() => resolveAssetUrl(imageUrl), [imageUrl]);
  const [assetFailed, setAssetFailed] = useState(false);

  useEffect(() => {
    setAssetFailed(false);
  }, [imageUrl]);

  const activeImageUrl = generatedAssetUrl ?? (RegisteredComponent ? '' : rawImageUrl);
  const shouldRenderImage = activeImageUrl.length > 0 && !assetFailed;
  const shouldRenderRegisteredComponent = !shouldRenderImage && RegisteredComponent !== undefined;

  return (
    <div className="absolute inset-0">
      <AnimatePresence mode="wait">
        {shouldRenderImage ? (
          <motion.img
            key={activeImageUrl}
            src={activeImageUrl}
            alt={`${imageUrl} background`}
            data-testid="story-background-image"
            className="absolute inset-0 h-full w-full object-cover"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            onError={() => setAssetFailed(true)}
          />
        ) : shouldRenderRegisteredComponent ? (
          <motion.div
            key={imageUrl}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          >
            <RegisteredComponent />
          </motion.div>
        ) : (
          <motion.div
            key={`${imageUrl}-fallback`}
            className="absolute inset-0 bg-slate-900"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          />
        )}
      </AnimatePresence>
      <div
        className="absolute inset-0"
        style={{ backgroundColor: `rgba(26, 26, 46, ${overlayOpacity})` }}
      />
    </div>
  );
}
