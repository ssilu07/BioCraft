/**
 * celebration.ts
 * Clean scientific lab celebration hook.
 * Confetti bursts are intentionally disabled so the interactive 3D biology lab
 * stays professional, distraction-free, and free of WebGL overlay flashes.
 */

export function fireCelebrationConfetti(_opts: {
  particleCount?: number;
  spread?: number;
  origin?: { x?: number; y?: number };
  colors?: string[];
} = {}): void {
  // Intentionally a no-op: use subtle completion badges and crisp audio chimes instead.
}
