/**
 * OnboardingTour.tsx
 * Lightweight, non-blocking 3-Step Interactive FTUE Onboarding Walkthrough
 */

import React, { useState, useEffect } from 'react';
import { Microscope, FlaskConical, Target, ChevronRight, ChevronLeft, X, Sparkles } from 'lucide-react';

export const ONBOARDING_STORAGE_KEY = 'biocraft_onboarding_done';

export interface OnboardingTourStep {
  title: string;
  body: string;
  highlight: string;
}

interface OnboardingTourProps {
  isOpen: boolean;
  onComplete: () => void;
  theme: 'dark' | 'light';
  dir?: 'ltr' | 'rtl';
  labels?: {
    stepLabel: string;
    skip: string;
    back: string;
    next: string;
    startLab: string;
    steps: [OnboardingTourStep, OnboardingTourStep, OnboardingTourStep];
  };
}

const DEFAULT_STEPS: [OnboardingTourStep, OnboardingTourStep, OnboardingTourStep] = [
  {
    title: 'Explore the 3D Cell',
    body: 'Drag to rotate, pinch/scroll or use 10× / 100× / 1000× zoom, and tap any organelle badge to inspect it.',
    highlight: '3D Viewport & Zoom',
  },
  {
    title: 'Use the Pipette Tools',
    body: 'Open Tools (left) to inject Glucose & Oxygen, or test Toxins & Tonicity, and watch Telemetry (right) react in real time.',
    highlight: 'Tools & Live Telemetry',
  },
  {
    title: 'Complete Missions & Unlock Bio-Dex',
    body: 'Open Missions to complete Mission 1 (Achieve Mitosis) and discover new strains in Bio-Dex.',
    highlight: 'Missions & Bio-Dex',
  },
];

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  isOpen,
  onComplete,
  theme,
  dir = 'ltr',
  labels,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';
  const steps = labels?.steps ?? DEFAULT_STEPS;
  const currentStep = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  const icons = [Microscope, FlaskConical, Target];
  const StepIcon = icons[stepIndex] || Sparkles;

  const finish = () => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    onComplete();
  };

  return (
    <div
      dir={dir}
      role="dialog"
      aria-label="BioCraft Quick Guide"
      style={{ bottom: 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 64px)' }}
      className="fixed inset-x-0 z-[65] flex justify-center px-2.5 pointer-events-none"
    >
      <div
        className={`pointer-events-auto w-full max-w-sm rounded-2xl border p-3 sm:p-4 backdrop-blur-xl shadow-2xl transition-all ${
          isDark
            ? 'bg-slate-950/92 border-cyan-400/50 text-slate-100 shadow-[0_12px_48px_rgba(6,182,212,0.28)]'
            : 'bg-white/95 border-cyan-500/50 text-slate-900 shadow-xl'
        }`}
      >
        {/* Top Row: Step indicator & Skip/Close */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-400 border border-cyan-400/30">
              <Sparkles size={10} />
              {labels?.stepLabel ?? 'Quick Guide'} {stepIndex + 1}/{steps.length}
            </span>
            <span className={`text-[10px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {currentStep.highlight}
            </span>
          </div>

          <button
            onClick={finish}
            aria-label="Skip Quick Guide"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
              isDark
                ? 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <span>{labels?.skip ?? 'Skip'}</span>
            <X size={13} />
          </button>
        </div>

        {/* Content */}
        <div className="flex items-start gap-3.5">
          <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shrink-0">
            <StepIcon size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-extrabold tracking-tight mb-1">
              {currentStep.title}
            </h3>
            <p className={`text-xs sm:text-[13px] leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {currentStep.body}
            </p>
          </div>
        </div>

        {/* Progress Dots & Navigation Buttons */}
        <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-500/20">
          <div className="flex items-center gap-1.5">
            {steps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setStepIndex(idx)}
                aria-label={`Step ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'w-6 bg-cyan-400'
                    : isDark
                    ? 'w-2 bg-slate-700 hover:bg-slate-600'
                    : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                onClick={() => setStepIndex(prev => Math.max(0, prev - 1))}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                  isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <ChevronLeft size={14} />
                <span>{labels?.back ?? 'Back'}</span>
              </button>
            )}

            {!isLastStep ? (
              <button
                onClick={() => setStepIndex(prev => Math.min(steps.length - 1, prev + 1))}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-extrabold shadow-md hover:brightness-110 transition-all"
              >
                <span>{labels?.next ?? 'Next'}</span>
                <ChevronRight size={14} />
              </button>
            ) : (
              <button
                onClick={finish}
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-xs font-black shadow-md hover:brightness-110 transition-all"
              >
                <Sparkles size={13} />
                <span>{labels?.startLab ?? 'Start Lab'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
