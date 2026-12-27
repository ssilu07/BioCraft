/**
 * CrisprDesignerModal.tsx
 * Custom CRISPR-Cas9 gRNA Designer & Off-Target Analyzer Workbench:
 * - Scans active DNA strand for valid 5'-NGG-3' PAM sites
 * - Interactive 20-nucleotide gRNA editor (A=Green, U/T=Red, C=Blue, G=Amber) + NGG PAM lock
 * - Donor Repair Template selector (Heat-Shock Chaperone, ATP Boost, ACE2 Shield, Sickle Correction)
 * - Live On-Target Efficiency % and Off-Target Mutation Risk % bars
 * - Execute Cas9 Cleavage with haptic feedback, laser-snip audio, and 3D DNA cleavage flash
 */

import React, { useEffect, useMemo, useState } from 'react';
import { X, Scissors, Lock, AlertTriangle, CheckCircle2, Sparkles, Wand2 } from 'lucide-react';
import {
  DONOR_REPAIR_TEMPLATES,
  DonorRepairTemplate,
  GeneticsEngine,
  NucleotideRNA
} from '../engine/GeneticsTranslator';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { hapticService } from '../services/HapticService';
import { useLanguage } from '../context/LanguageContext';

interface CrisprDesignerModalProps {
  isOpen: boolean;
  onClose: () => void;
  mRnaSequence: string;
  onExecuteCleavage: (payload: {
    donor: DonorRepairTemplate;
    onTargetEfficiency: number;
    offTargetRisk: number;
    offTargetTriggered: boolean;
    gRnaSequence: string;
  }) => void;
  theme: 'dark' | 'light';
}

const RNA_BASES: NucleotideRNA[] = ['A', 'U', 'C', 'G'];

const TILE_COLORS: Record<string, string> = {
  A: 'bg-emerald-500/20 border-emerald-400 text-emerald-300',
  U: 'bg-rose-500/20 border-rose-400 text-rose-300',
  T: 'bg-rose-500/20 border-rose-400 text-rose-300',
  C: 'bg-blue-500/20 border-blue-400 text-blue-300',
  G: 'bg-amber-500/20 border-amber-400 text-amber-300'
};

const TILE_COLORS_LIGHT: Record<string, string> = {
  A: 'bg-emerald-100 border-emerald-500 text-emerald-800',
  U: 'bg-rose-100 border-rose-500 text-rose-800',
  T: 'bg-rose-100 border-rose-500 text-rose-800',
  C: 'bg-blue-100 border-blue-500 text-blue-800',
  G: 'bg-amber-100 border-amber-500 text-amber-800'
};

export const CrisprDesignerModal: React.FC<CrisprDesignerModalProps> = ({
  isOpen,
  onClose,
  mRnaSequence,
  onExecuteCleavage,
  theme
}) => {
  const { t, dir } = useLanguage();
  const isDark = theme === 'dark';

  // Convert active mRNA to DNA coding strand (5'->3') for PAM scanning
  const codingStrand = useMemo(
    () => mRnaSequence.replace(/U/g, 'T').replace(/[^ATCG]/g, ''),
    [mRnaSequence]
  );

  const pamSites = useMemo(() => GeneticsEngine.scanPamSites(codingStrand), [codingStrand]);
  const [selectedSiteIdx, setSelectedSiteIdx] = useState<number>(0);
  const activeSite = pamSites[selectedSiteIdx] || pamSites[0];

  const [gRnaBases, setGRnaBases] = useState<string[]>(() =>
    activeSite.protospacer20.replace(/T/g, 'U').split('')
  );
  const [selectedDonorId, setSelectedDonorId] = useState<string>(DONOR_REPAIR_TEMPLATES[0].id);
  const [lastLog, setLastLog] = useState<string | null>(null);

  useEffect(() => {
    if (activeSite) {
      setGRnaBases(activeSite.protospacer20.replace(/T/g, 'U').split(''));
    }
  }, [activeSite?.locusIndex, activeSite?.protospacer20]);

  const gRnaString = gRnaBases.join('');
  const analysis = useMemo(
    () => GeneticsEngine.analyzeGuideRna(gRnaString, activeSite?.protospacer20 || '', true),
    [gRnaString, activeSite]
  );

  const selectedDonor =
    DONOR_REPAIR_TEMPLATES.find((d) => d.id === selectedDonorId) || DONOR_REPAIR_TEMPLATES[0];

  if (!isOpen) return null;

  const cycleBase = (index: number) => {
    const cur = (gRnaBases[index] as NucleotideRNA) || 'A';
    const next = RNA_BASES[(RNA_BASES.indexOf(cur) + 1) % RNA_BASES.length];
    const updated = [...gRnaBases];
    updated[index] = next;
    setGRnaBases(updated);
    audioSynth.playNucleotideClick(next);
    hapticService.trigger('light');
  };

  const handleAutoOptimize = () => {
    const optimal = activeSite.protospacer20.replace(/T/g, 'U').split('');
    setGRnaBases(optimal);
    audioSynth.playOpticalClick(2);
    hapticService.trigger('light');
  };

  const handleCleavage = () => {
    const offTargetTriggered = analysis.offTargetRisk > 45 && Math.random() < analysis.offTargetRisk / 110;
    audioSynth.playCrisprCleavage();
    hapticService.trigger('heavy');

    onExecuteCleavage({
      donor: selectedDonor,
      onTargetEfficiency: analysis.onTargetEfficiency,
      offTargetRisk: analysis.offTargetRisk,
      offTargetTriggered,
      gRnaSequence: gRnaString
    });

    setLastLog(
      offTargetTriggered
        ? `Cas9 cleaved at ${activeSite.pam} — WARNING: Off-target indel detected (${analysis.offTargetRisk}% risk)!`
        : `Cas9 precision splice complete! Spliced ${selectedDonor.shortLabel} (${analysis.onTargetEfficiency}% efficiency).`
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crispr-modal-title"
      dir={dir}
      style={{
        paddingTop: 'calc(var(--safe-top, 0px) + 12px)',
        paddingBottom: 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 12px)',
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm"
    >
      <div
        style={{ maxHeight: 'calc(100dvh - var(--safe-top, 0px) - var(--ad-banner-height, 0px) - var(--safe-bottom, 0px) - 28px)' }}
        className={`relative w-full max-w-4xl overflow-y-auto rounded-3xl border shadow-2xl p-4 sm:p-6 transition-all ${
          isDark
            ? 'bg-slate-950/95 border-amber-500/35 text-slate-100'
            : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-500/20">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500/20 to-rose-500/20 border border-amber-500/40">
              <Scissors size={20} className="text-amber-400" />
            </div>
            <div>
              <h2 id="crispr-modal-title" className="text-base sm:text-lg font-extrabold tracking-tight">
                {t.crispr.title}
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {t.crispr.subtitlePrefix} <span className="font-mono font-bold text-amber-400">5&apos;-NGG-3&apos;</span> {t.crispr.subtitleSuffix}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label={t.crispr.closeLabel}
            className={`p-2 rounded-xl border transition-all ${
              isDark
                ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
            }`}
          >
            <X size={18} />
          </button>
        </div>

        {/* PAM Site Selector */}
        <div className="pt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {t.crispr.targetPam}
              </span>
              {pamSites.map((site, idx) => (
                <button
                  key={`${site.locusIndex}-${site.pam}`}
                  onClick={() => {
                    setSelectedSiteIdx(idx);
                    audioSynth.playOpticalClick(0);
                  }}
                  className={`px-2.5 py-1 rounded-xl border text-xs font-mono font-bold transition-all ${
                    selectedSiteIdx === idx
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                      : isDark
                      ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-500/50'
                      : 'bg-slate-100 border-slate-300 text-slate-700 hover:border-amber-500'
                  }`}
                >
                  {site.label}
                </button>
              ))}
            </div>

            <button
              onClick={handleAutoOptimize}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 text-xs font-semibold hover:bg-cyan-500/25 transition-all"
            >
              <Wand2 size={13} />
              <span>Auto-Match Target</span>
            </button>
          </div>

          {/* Interactive 20-nt gRNA Tiles + NGG PAM Lock */}
          <div
            className={`rounded-2xl border p-3.5 ${
              isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                20-nt Guide RNA (Click any tile to edit base)
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                GC Content: <strong className="text-cyan-400">{analysis.gcContent}%</strong> (Optimal 40–60%)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {gRnaBases.map((base, idx) => {
                const colorClass = isDark
                  ? TILE_COLORS[base] || TILE_COLORS.A
                  : TILE_COLORS_LIGHT[base] || TILE_COLORS_LIGHT.A;
                return (
                  <button
                    key={idx}
                    onClick={() => cycleBase(idx)}
                    title={`Position ${idx + 1}: ${base} (click to mutate)`}
                    className={`w-8 h-9 rounded-lg border font-mono text-sm font-extrabold flex flex-col items-center justify-center transition-all hover:scale-105 active:scale-95 ${colorClass}`}
                  >
                    <span>{base}</span>
                    <span className="text-[8px] opacity-60 leading-none">{idx + 1}</span>
                  </button>
                );
              })}

              {/* Glowing NGG PAM Lock Indicator */}
              <div className="ml-1 flex items-center gap-1.5 px-3 h-9 rounded-lg border border-amber-400/70 bg-amber-500/20 text-amber-300 font-mono text-xs font-extrabold shadow-[0_0_15px_rgba(245,158,11,0.35)]">
                <Lock size={12} className="text-amber-400" />
                <span>PAM: {activeSite?.pam || 'NGG'}</span>
              </div>
            </div>
          </div>

          {/* Dual Live Efficiency & Risk Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className={`rounded-2xl border p-3.5 ${
                isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={14} /> On-Target Efficiency
                </span>
                <span className="font-mono text-emerald-400">{analysis.onTargetEfficiency}%</span>
              </div>
              <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300"
                  style={{ width: `${analysis.onTargetEfficiency}%` }}
                />
              </div>
            </div>

            <div
              className={`rounded-2xl border p-3.5 ${
                isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="text-rose-400 flex items-center gap-1">
                  <AlertTriangle size={14} /> Off-Target Mutation Risk
                </span>
                <span className="font-mono text-rose-400">{analysis.offTargetRisk}%</span>
              </div>
              <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div
                  className={`h-full transition-all duration-300 ${
                    analysis.offTargetRisk > 45
                      ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                      : 'bg-amber-400'
                  }`}
                  style={{ width: `${analysis.offTargetRisk}%` }}
                />
              </div>
            </div>
          </div>

          {analysis.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300 space-y-0.5">
              {analysis.warnings.map((w, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <AlertTriangle size={12} className="shrink-0 text-amber-400" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Donor Repair Templates */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">
              Select Donor Repair Template (HDR Splice)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DONOR_REPAIR_TEMPLATES.map((donor) => {
                const selected = donor.id === selectedDonorId;
                return (
                  <button
                    key={donor.id}
                    onClick={() => {
                      setSelectedDonorId(donor.id);
                      audioSynth.playNucleotideClick('C');
                    }}
                    className={`text-left rounded-2xl border p-3 transition-all ${
                      selected
                        ? isDark
                          ? 'bg-indigo-950/60 border-indigo-400 shadow-[0_0_16px_rgba(99,102,241,0.25)]'
                          : 'bg-indigo-50 border-indigo-500 shadow-sm'
                        : isDark
                        ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold">{donor.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400">
                        {donor.effectSummary}
                      </span>
                    </div>
                    <p className={`mt-1 text-[11px] leading-snug ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {donor.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feedback Log */}
          {lastLog && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs font-mono ${
                lastLog.includes('WARNING')
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {lastLog}
            </div>
          )}

          {/* Execute Cas9 Cleavage CTA */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={handleCleavage}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:brightness-110 text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-500/25 transition-all active:scale-95"
            >
              <Scissors size={16} />
              <span>Execute Cas9 Cleavage</span>
              <Sparkles size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
