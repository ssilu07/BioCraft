/**
 * BioDexModal.tsx
 * Collectible Microbiology & Strain Encyclopedia Modal:
 * - Locked (silhouette + cryptic hint) vs Unlocked (vibrant badge, rarity glow, timestamp, lore)
 * - Filter Tabs: All, Unlocked, Genetic, Extremophile, Immune, Metabolic
 * - 1-Click Shareable Bio-Card (PNG badge download + clipboard summary with toast confirmation)
 */

import React, { useMemo, useState } from 'react';
import {
  BIODEX_ENTRIES,
  BioDexEntry,
  downloadBioCardPng,
  formatBioCardSummary
} from '../engine/BioDexRegistry';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { useLanguage } from '../context/LanguageContext';
import {
  X,
  BookOpen,
  Lock,
  Sparkles,
  Download,
  Share2,
  Check,
  Dna,
  Flame,
  Shield,
  Zap
} from 'lucide-react';

interface BioDexModalProps {
  isOpen: boolean;
  onClose: () => void;
  unlockedMap: Record<string, string>;
  theme: 'dark' | 'light';
}

type FilterTab = 'All' | 'Unlocked' | 'Genetic' | 'Extremophile' | 'Immune' | 'Metabolic';

const RARITY_STYLES: Record<string, { dark: string; light: string }> = {
  Common: {
    dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    light: 'bg-emerald-100 text-emerald-800 border-emerald-400',
  },
  Rare: {
    dark: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    light: 'bg-sky-100 text-sky-800 border-sky-400',
  },
  Epic: {
    dark: 'bg-purple-500/20 text-purple-300 border-purple-500/50',
    light: 'bg-purple-100 text-purple-800 border-purple-400',
  },
  Legendary: {
    dark: 'bg-amber-500/20 text-amber-300 border-amber-400/60',
    light: 'bg-amber-100 text-amber-900 border-amber-500',
  },
};

export const BioDexModal: React.FC<BioDexModalProps> = ({
  isOpen,
  onClose,
  unlockedMap,
  theme
}) => {
  const [activeTab, setActiveTab] = useState<FilterTab>('All');
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const { t, dir } = useLanguage();
  const isDark = theme === 'dark';

  const unlockedCount = Object.keys(unlockedMap).length;

  const filteredEntries = useMemo(() => {
    return BIODEX_ENTRIES.filter((entry) => {
      if (activeTab === 'All') return true;
      if (activeTab === 'Unlocked') return Boolean(unlockedMap[entry.id]);
      return entry.category === activeTab;
    });
  }, [activeTab, unlockedMap]);

  if (!isOpen) return null;

  const handleShareCard = async (entry: BioDexEntry) => {
    const unlockedAt = unlockedMap[entry.id] || new Date().toISOString();
    const downloaded = downloadBioCardPng(entry, unlockedAt);
    const summary = formatBioCardSummary(entry);

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summary);
      }
    } catch {
      // Clipboard fallback ignored
    }

    audioSynth.playAtpChime(1.25);
    setSharedId(entry.id);
    setToastMsg(
      downloaded
        ? `Bio-Card PNG downloaded & summary copied for ${entry.name}!`
        : `Bio-Card summary copied for ${entry.name}!`
    );
    setTimeout(() => {
      setSharedId(null);
      setToastMsg(null);
    }, 3000);
  };

  const getCategoryIcon = (cat: BioDexEntry['category']) => {
    switch (cat) {
      case 'Genetic':
        return <Dna size={13} />;
      case 'Extremophile':
        return <Flame size={13} />;
      case 'Immune':
        return <Shield size={13} />;
      case 'Metabolic':
        return <Zap size={13} />;
    }
  };

  const tabs: FilterTab[] = ['All', 'Unlocked', 'Genetic', 'Extremophile', 'Immune', 'Metabolic'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="biodex-modal-title"
      dir={dir}
      style={{
        paddingTop: 'calc(var(--safe-top, 0px) + 12px)',
        paddingBottom: 'calc(var(--ad-banner-height, 0px) + var(--safe-bottom, 0px) + 12px)',
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm animate-fade-in"
    >
      <div
        style={{ maxHeight: 'calc(100dvh - var(--safe-top, 0px) - var(--ad-banner-height, 0px) - var(--safe-bottom, 0px) - 28px)' }}
        className={`relative w-full max-w-4xl flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-slate-950/95 border-cyan-500/40 text-slate-100'
            : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${
                isDark
                  ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-400'
                  : 'bg-cyan-100 border-cyan-400 text-cyan-700'
              }`}
            >
              <BookOpen size={20} />
            </div>
            <div>
              <h2 id="biodex-modal-title" className="text-base sm:text-lg font-extrabold tracking-tight flex items-center gap-2">
                <span>{t.biodex.title}</span>
                <span
                  className={`text-xs font-mono px-2 py-0.5 rounded-full border ${
                    isDark
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                      : 'bg-emerald-100 border-emerald-400 text-emerald-800'
                  }`}
                >
                  {unlockedCount} / {BIODEX_ENTRIES.length} {t.biodex.discoveredLabel}
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                {t.biodex.subtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label={t.biodex.closeLabel}
            className={`p-2 rounded-xl border transition-all ${
              isDark
                ? 'border-slate-700 hover:bg-slate-800 text-slate-400 hover:text-white'
                : 'border-slate-300 hover:bg-slate-100 text-slate-600 hover:text-slate-900'
            }`}
            title={t.biodex.closeLabel}
          >
            <X size={18} />
          </button>
        </div>

        {/* Filter Tabs */}
        <div
          className={`flex items-center gap-1.5 px-5 py-2.5 overflow-x-auto border-b ${
            isDark ? 'border-slate-800/80 bg-slate-950/60' : 'border-slate-200 bg-slate-50/60'
          }`}
        >
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                audioSynth.playOpticalClick(0);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === tab
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md'
                  : isDark
                  ? 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Toast confirmation inside modal */}
        {toastMsg && (
          <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <Check size={14} className="text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Specimen Cards Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredEntries.map((entry) => {
            const unlockedAt = unlockedMap[entry.id];
            const isUnlocked = Boolean(unlockedAt);
            const rarityStyle = RARITY_STYLES[entry.rarity][isDark ? 'dark' : 'light'];

            return (
              <div
                key={entry.id}
                className={`relative rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                  isUnlocked
                    ? isDark
                      ? 'bg-slate-900/75 border-slate-700/80 hover:border-cyan-400/60 shadow-lg'
                      : 'bg-white border-slate-300 hover:border-cyan-500 shadow-sm'
                    : isDark
                    ? 'bg-slate-900/30 border-slate-800/70 opacity-80'
                    : 'bg-slate-100/70 border-slate-200 opacity-85'
                }`}
                style={
                  isUnlocked
                    ? { boxShadow: `0 0 22px -10px ${entry.accentHex}` }
                    : undefined
                }
              >
                <div>
                  {/* Top Row: Category & Rarity */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg border ${
                        isDark
                          ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                          : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}
                    >
                      {getCategoryIcon(entry.category)}
                      {entry.category}
                    </span>

                    <span
                      className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-lg border uppercase ${rarityStyle}`}
                    >
                      {entry.rarity}
                    </span>
                  </div>

                  {/* Specimen Badge + Title */}
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center border ${
                        isUnlocked
                          ? 'text-white shadow-inner'
                          : isDark
                          ? 'bg-slate-800/80 border-slate-700 text-slate-500'
                          : 'bg-slate-200 border-slate-300 text-slate-400'
                      }`}
                      style={
                        isUnlocked
                          ? {
                              background: `linear-gradient(135deg, ${entry.accentHex}cc, #0f172a)`,
                              borderColor: entry.accentHex,
                            }
                          : undefined
                      }
                    >
                      {isUnlocked ? <Sparkles size={20} /> : <Lock size={18} />}
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold leading-tight truncate">
                        {isUnlocked ? entry.name : 'Undiscovered Strain'}
                      </h3>
                      <p
                        className={`text-[11px] italic truncate ${
                          isDark ? 'text-cyan-400/90' : 'text-cyan-700'
                        }`}
                      >
                        {isUnlocked ? entry.scientificName : 'Specimen Silhouette'}
                      </p>
                    </div>
                  </div>

                  {/* Description or Cryptic Hint */}
                  <p
                    className={`mt-3 text-xs leading-relaxed ${
                      isUnlocked
                        ? isDark
                          ? 'text-slate-300'
                          : 'text-slate-700'
                        : isDark
                        ? 'text-slate-400 italic'
                        : 'text-slate-500 italic'
                    }`}
                  >
                    {isUnlocked ? entry.description : `Hint: ${entry.hint}`}
                  </p>

                  {/* Traits */}
                  {isUnlocked && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {entry.statBonuses.map((bonus) => (
                        <span
                          key={bonus}
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${
                            isDark
                              ? 'bg-slate-950/70 border-slate-700 text-slate-300'
                              : 'bg-slate-50 border-slate-300 text-slate-700'
                          }`}
                        >
                          {bonus}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer: Timestamp & Share Card Button */}
                {isUnlocked && (
                  <div
                    className={`pt-2.5 mt-1 border-t flex items-center justify-between gap-2 ${
                      isDark ? 'border-slate-800' : 'border-slate-200'
                    }`}
                  >
                    <span className="text-[10px] font-mono text-slate-400">
                      {new Date(unlockedAt).toLocaleDateString()}
                    </span>
                    <button
                      onClick={() => handleShareCard(entry)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all active:scale-95 ${
                        sharedId === entry.id
                          ? 'bg-emerald-500 text-slate-950'
                          : isDark
                          ? 'bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-300'
                          : 'bg-cyan-600 hover:bg-cyan-700 text-white'
                      }`}
                    >
                      {sharedId === entry.id ? (
                        <>
                          <Check size={12} />
                          Shared
                        </>
                      ) : (
                        <>
                          <Download size={12} />
                          <Share2 size={11} />
                          Share Card
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
