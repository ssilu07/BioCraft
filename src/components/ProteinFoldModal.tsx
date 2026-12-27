/**
 * ProteinFoldModal.tsx
 * 3D Protein Folding & Misfolding Workbench Modal:
 * - Embeds interactive Three.js ProteinFoldCanvas
 * - Animated circular Folding Stability Gauge (0-100%) + Status Badge
 * - Wildtype vs Mutated Ghost Wireframe Overlay Toggle
 * - Live / Override Temperature & pH Denaturation Stress Sliders
 * - Dual-Theme Support (Dark Cyber-Navy & Light Clinical Bio-Lab)
 */

import React, { useState } from 'react';
import { X, Dna, Flame, Droplets, Eye, RotateCcw, Sparkles } from 'lucide-react';
import { AminoAcidInfo, GeneticsEngine, PRESET_GENES } from '../engine/GeneticsTranslator';
import { ProteinFoldCanvas } from './ProteinFoldCanvas';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { useLanguage } from '../context/LanguageContext';

interface ProteinFoldModalProps {
  isOpen: boolean;
  onClose: () => void;
  polypeptide: AminoAcidInfo[];
  activeGeneId: string;
  liveTemperature: number;
  livePh: number;
  isSickleCell: boolean;
  isThermostable: boolean;
  theme: 'dark' | 'light';
}

export const ProteinFoldModal: React.FC<ProteinFoldModalProps> = ({
  isOpen,
  onClose,
  polypeptide,
  activeGeneId,
  liveTemperature,
  livePh,
  isSickleCell,
  isThermostable,
  theme
}) => {
  const [showWildtypeOverlay, setShowWildtypeOverlay] = useState<boolean>(true);
  const [useLiveEnv, setUseLiveEnv] = useState<boolean>(true);
  const [testTemp, setTestTemp] = useState<number>(37);
  const [testPh, setTestPh] = useState<number>(7.35);
  const { t, dir } = useLanguage();

  if (!isOpen) return null;

  const isDark = theme === 'dark';
  const effectiveTemp = useLiveEnv ? liveTemperature : testTemp;
  const effectivePh = useLiveEnv ? livePh : testPh;

  const folding = GeneticsEngine.computeProteinFolding(
    polypeptide,
    effectiveTemp,
    effectivePh,
    isSickleCell,
    isThermostable
  );

  const activeGene = PRESET_GENES.find((g) => g.id === activeGeneId) || PRESET_GENES[0];

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - folding.stability / 100);

  const statusColors =
    folding.status === 'Native Fold'
      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
      : folding.status === 'Misfolded / Aggregating'
      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
      : 'bg-rose-500/20 text-rose-400 border-rose-500/40';

  const gaugeStroke =
    folding.status === 'Native Fold'
      ? '#10b981'
      : folding.status === 'Misfolded / Aggregating'
      ? '#f59e0b'
      : '#f43f5e';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="protein-fold-modal-title"
      dir={dir}
      style={{
        paddingTop: 'calc(var(--safe-top, 0px) + 12px)',
        paddingBottom: 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 12px)',
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm"
    >
      <div
        style={{ maxHeight: 'calc(100dvh - var(--safe-top, 0px) - var(--ad-banner-height, 0px) - var(--safe-bottom, 0px) - 28px)' }}
        className={`relative w-full max-w-4xl overflow-y-auto rounded-3xl border shadow-2xl p-4 sm:p-6 transition-all ${
          isDark
            ? 'bg-slate-950/95 border-cyan-500/35 text-slate-100'
            : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-500/20">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30">
              <Dna size={20} className="text-cyan-400" />
            </div>
            <div>
              <h2 id="protein-fold-modal-title" className="text-base sm:text-lg font-extrabold tracking-tight">
                {t.proteinFold.title}
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {t.proteinFold.activePolypeptide} <span className="font-bold text-cyan-400">{activeGene.symbol}</span> ({polypeptide.length} {t.proteinFold.residues})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label={t.proteinFold.closeLabel}
            className={`p-2 rounded-xl border transition-all ${
              isDark
                ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
            }`}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-4">
          {/* 3D Viewport */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div
              className={`relative h-72 sm:h-96 rounded-2xl border overflow-hidden ${
                isDark ? 'border-cyan-500/30 bg-[#050b18]' : 'border-slate-300 bg-slate-100'
              }`}
            >
              <ProteinFoldCanvas
                polypeptide={polypeptide}
                activeGeneId={activeGeneId}
                temperature={effectiveTemp}
                ph={effectivePh}
                isSickleCell={isSickleCell}
                isThermostable={isThermostable}
                showWildtypeOverlay={showWildtypeOverlay}
                theme={theme}
              />

              {/* Top-left overlay toggle */}
              <button
                onClick={() => {
                  setShowWildtypeOverlay(!showWildtypeOverlay);
                  audioSynth.playOpticalClick(0);
                }}
                className={`absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-semibold backdrop-blur-md transition-all ${
                  showWildtypeOverlay
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                    : isDark
                    ? 'bg-slate-900/80 border-slate-700 text-slate-300'
                    : 'bg-white/90 border-slate-300 text-slate-700'
                }`}
              >
                <Eye size={13} />
                <span>{t.proteinFold.wildtypeGhost} {showWildtypeOverlay ? 'ON' : 'OFF'}</span>
              </button>

              <div className="absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono pointer-events-none">
                <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-black/50 text-slate-200 backdrop-blur-sm">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> {t.proteinFold.hydrophobic}</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-500" /> {t.proteinFold.polar}</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> {t.proteinFold.charged}</span>
                </div>
                <span className="px-2 py-1 rounded-lg bg-black/50 text-slate-300 backdrop-blur-sm">
                  Drag to rotate 3D ribbon
                </span>
              </div>
            </div>
          </div>

          {/* Telemetry & Stress Controls */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {/* Folding Stability Circular Gauge */}
            <div
              className={`rounded-2xl border p-4 flex items-center gap-4 ${
                isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke={isDark ? '#1e293b' : '#e2e8f0'}
                    strokeWidth="7"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    fill="none"
                    stroke={gaugeStroke}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute text-base font-extrabold font-mono">
                  {folding.stability}%
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-mono uppercase text-slate-400">
                  Folding Stability
                </div>
                <div className={`inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full border text-xs font-bold ${statusColors}`}>
                  <Sparkles size={11} />
                  <span>{folding.status}</span>
                </div>
                <div className={`mt-2 text-xs font-mono ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  Hydrophobicity Index: <span className="font-bold text-amber-400">{folding.hydrophobicityIndex}</span>
                </div>
              </div>
            </div>

            {/* Environment Stress Tester */}
            <div
              className={`rounded-2xl border p-4 flex flex-col gap-3 ${
                isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  Denaturation Stress Probe
                </span>
                <button
                  onClick={() => setUseLiveEnv(!useLiveEnv)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border transition-all ${
                    useLiveEnv
                      ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400'
                      : 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                  }`}
                >
                  {useLiveEnv ? 'Synced to Live Cell' : 'Manual Probe'}
                </button>
              </div>

              {/* Temperature Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="flex items-center gap-1 text-amber-400">
                    <Flame size={13} /> Temperature
                  </span>
                  <span className="font-bold">{effectiveTemp.toFixed(1)}°C</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={105}
                  step={1}
                  value={effectiveTemp}
                  onChange={(e) => {
                    setUseLiveEnv(false);
                    setTestTemp(Number(e.target.value));
                  }}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="text-[10px] text-slate-400">
                  {isThermostable
                    ? 'SOX Chaperone active: resists thermal unfolding up to 98°C'
                    : 'Hydrogen bonds destabilize above 45°C'}
                </div>
              </div>

              {/* pH Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="flex items-center gap-1 text-cyan-400">
                    <Droplets size={13} /> Intracellular pH
                  </span>
                  <span className="font-bold">{effectivePh.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={6.2}
                  max={8.2}
                  step={0.05}
                  value={effectivePh}
                  onChange={(e) => {
                    setUseLiveEnv(false);
                    setTestPh(Number(e.target.value));
                  }}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
                <div className="text-[10px] text-slate-400">
                  Optimal native window: pH 7.15 – 7.55
                </div>
              </div>

              {!useLiveEnv && (
                <button
                  onClick={() => {
                    setUseLiveEnv(true);
                    setTestTemp(37);
                    setTestPh(7.35);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                    isDark
                      ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                      : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                  }`}
                >
                  <RotateCcw size={12} />
                  <span>Re-sync to Live Cell Environment</span>
                </button>
              )}
            </div>

            {/* Polypeptide Sequence Strip */}
            <div
              className={`rounded-2xl border p-3 ${
                isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="text-[10px] font-mono uppercase text-slate-400 mb-1.5">
                Primary Polypeptide Chain
              </div>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                {polypeptide.map((aa, idx) => (
                  <span
                    key={`${aa.code3}-${idx}`}
                    className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-white"
                    style={{ backgroundColor: aa.color }}
                    title={`${aa.name} (${aa.polarity}, KD: ${aa.hydrophobicity})`}
                  >
                    {aa.code3}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
