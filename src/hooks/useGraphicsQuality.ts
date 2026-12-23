/**
 * useGraphicsQuality.ts
 * Persists graphics quality mode ('eco' default on mobile/touch/Capacitor Android, 'high' on desktop).
 */

import { useCallback, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { GraphicsQualityMode } from '../engine/Bio3DRenderer';

const QUALITY_STORAGE_KEY = 'biocraft_graphics_quality';

export function useGraphicsQuality() {
  const [qualityMode, setQualityMode] = useState<GraphicsQualityMode>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(QUALITY_STORAGE_KEY);
        if (saved === 'eco' || saved === 'high') return saved;
      } catch {
        // Ignore storage errors
      }
      const isTouchOrMobile =
        Capacitor.isNativePlatform() ||
        window.innerWidth < 768 ||
        'ontouchstart' in window;
      return isTouchOrMobile ? 'eco' : 'high';
    }
    return 'high';
  });

  const toggleQuality = useCallback(() => {
    setQualityMode((prev) => {
      const next: GraphicsQualityMode = prev === 'eco' ? 'high' : 'eco';
      try {
        localStorage.setItem(QUALITY_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  return { qualityMode, toggleQuality };
}
