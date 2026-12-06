/**
 * HapticService.ts
 * Unified tactile haptic feedback utility for BioCraft.
 * Uses Capacitor Haptics on native Android (when available) and falls back
 * to navigator.vibrate on supported mobile web browsers.
 * Respects user mute/haptic preference.
 */

import { Capacitor } from '@capacitor/core';

export type HapticPattern = 'light' | 'medium' | 'heavy' | 'double';

interface CapacitorHapticsPlugin {
  impact: (options: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void>;
  vibrate?: (options: { duration: number }) => Promise<void>;
}

class HapticService {
  private enabled: boolean = true;
  private hasUserInteracted: boolean = false;
  private nativePlugin: CapacitorHapticsPlugin | null | undefined = undefined;

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('biocraft_haptics_enabled');
      if (saved === 'false') {
        this.enabled = false;
      }
      const markActive = () => {
        this.hasUserInteracted = true;
      };
      window.addEventListener('pointerdown', markActive, { once: true, passive: true });
      window.addEventListener('keydown', markActive, { once: true, passive: true });
      window.addEventListener('touchstart', markActive, { once: true, passive: true });
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (typeof window !== 'undefined') {
      localStorage.setItem('biocraft_haptics_enabled', String(enabled));
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private async getNativeHaptics(): Promise<CapacitorHapticsPlugin | null> {
    if (this.nativePlugin !== undefined) {
      return this.nativePlugin;
    }

    if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
      this.nativePlugin = null;
      return null;
    }

    // Check Capacitor's registered Plugins bridge first
    const winCap = (window as unknown as { Capacitor?: { Plugins?: { Haptics?: CapacitorHapticsPlugin } } }).Capacitor;
    if (winCap?.Plugins?.Haptics) {
      this.nativePlugin = winCap.Plugins.Haptics;
      return this.nativePlugin;
    }

    // Safe runtime-only dynamic import so Vite web builds never fail if @capacitor/haptics is absent
    try {
      const moduleName = '@capacitor/haptics';
      const mod = await import(/* @vite-ignore */ moduleName);
      if (mod?.Haptics) {
        this.nativePlugin = mod.Haptics as CapacitorHapticsPlugin;
        return this.nativePlugin;
      }
    } catch {
      // @capacitor/haptics not installed; fall back to navigator.vibrate
    }

    this.nativePlugin = null;
    return null;
  }

  public trigger(pattern: HapticPattern = 'light'): void {
    if (!this.enabled || typeof window === 'undefined') return;

    void this.triggerAsync(pattern);
  }

  private async triggerAsync(pattern: HapticPattern): Promise<void> {
    const haptics = await this.getNativeHaptics();

    if (haptics) {
      try {
        if (pattern === 'light') {
          await haptics.impact({ style: 'LIGHT' });
          return;
        }
        if (pattern === 'medium') {
          await haptics.impact({ style: 'MEDIUM' });
          return;
        }
        if (pattern === 'heavy') {
          await haptics.impact({ style: 'HEAVY' });
          return;
        }
        if (pattern === 'double') {
          await haptics.impact({ style: 'HEAVY' });
          setTimeout(() => {
            void haptics.impact({ style: 'HEAVY' }).catch(() => {});
          }, 95);
          return;
        }
      } catch {
        // Fall through to navigator.vibrate
      }
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const userActive =
        this.hasUserInteracted ||
        (navigator as unknown as { userActivation?: { hasBeenActive?: boolean } }).userActivation?.hasBeenActive === true;
      if (!userActive) return;

      try {
        switch (pattern) {
          case 'light':
            navigator.vibrate(10);
            break;
          case 'medium':
            navigator.vibrate(24);
            break;
          case 'heavy':
            navigator.vibrate(48);
            break;
          case 'double':
            navigator.vibrate([40, 60, 55]);
            break;
        }
      } catch {
        // Ignore vibrate restrictions before user gesture
      }
    }
  }
}

export const hapticService = new HapticService();

export function hapticFeedback(pattern: HapticPattern = 'light'): void {
  hapticService.trigger(pattern);
}
