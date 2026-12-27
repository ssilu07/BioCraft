/**
 * ScenarioStudioModal.tsx
 * Custom Scenario Builder, Shareable BC1- Lab Codes & Printable Lab Report Export:
 * - 2-column (stacked on mobile) parameter studio with tactile range sliders
 * - Live Difficulty Estimator badge (Routine, Biohazard, Extremophile)
 * - Import / Share Lab Code bar (BC1-... + ?lab= URL)
 * - Publication-style Printable / PDF & JSON Lab Report view
 */

import React, { useMemo, useState } from 'react';
import {
  X,
  FlaskConical,
  Copy,
  Check,
  Upload,
  Play,
  Printer,
  Download,
  FileText,
  Sliders,
  Link2
} from 'lucide-react';
import {
  CustomObjectiveType,
  CustomScenarioConfig,
  CustomSimulationMode,
  DEFAULT_CUSTOM_SCENARIO,
  ExperimentReportData,
  decodeLabCode,
  downloadReportJson,
  encodeLabCode,
  estimateScenarioDifficulty
} from '../services/LabReportService';
import { PRESET_GENES } from '../engine/GeneticsTranslator';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { hapticService } from '../services/HapticService';
import { useLanguage } from '../context/LanguageContext';

interface ScenarioStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialScenario: CustomScenarioConfig;
  onLaunchScenario: (config: CustomScenarioConfig) => void;
  reportData: ExperimentReportData;
  theme: 'dark' | 'light';
}

export const ScenarioStudioModal: React.FC<ScenarioStudioModalProps> = ({
  isOpen,
  onClose,
  initialScenario,
  onLaunchScenario,
  reportData,
  theme
}) => {
  const [activeTab, setActiveTab] = useState<'studio' | 'report'>('studio');
  const [config, setConfig] = useState<CustomScenarioConfig>(initialScenario || DEFAULT_CUSTOM_SCENARIO);
  const [importCode, setImportCode] = useState<string>('');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const { t, dir } = useLanguage();

  const labCode = useMemo(() => encodeLabCode(config), [config]);
  const difficulty = useMemo(() => estimateScenarioDifficulty(config), [config]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  const difficultyStyles =
    difficulty === 'Extremophile'
      ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
      : difficulty === 'Biohazard'
      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
      : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(labCode);
      setCopiedCode(true);
      audioSynth.playOpticalClick(1);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard fallback
    }
  };

  const handleCopyShareUrl = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?lab=${encodeURIComponent(labCode)}`;
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      audioSynth.playOpticalClick(2);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard fallback
    }
  };

  const handleImport = () => {
    const raw = importCode.includes('lab=')
      ? decodeURIComponent(importCode.split('lab=')[1].split('&')[0])
      : importCode;
    const decoded = decodeLabCode(raw);
    if (!decoded) {
      setImportFeedback({ ok: false, msg: 'Invalid Lab Code. Expected BC1-... format.' });
      return;
    }
    setConfig(decoded);
    setImportCode('');
    setImportFeedback({ ok: true, msg: `Loaded "${decoded.title}"!` });
    audioSynth.playAtpChime(1.1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="scenario-studio-modal-title"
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
            ? 'bg-slate-950/95 border-cyan-500/35 text-slate-100'
            : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-500/20">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 border border-cyan-500/35">
              <FlaskConical size={20} className="text-cyan-400" />
            </div>
            <div>
              <h2 id="scenario-studio-modal-title" className="text-base sm:text-lg font-extrabold tracking-tight">
                {t.scenarioStudio.title}
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {t.scenarioStudio.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab Switcher */}
            <div className={`flex items-center p-0.5 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
              <button
                onClick={() => setActiveTab('studio')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'studio' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sliders size={12} />
                <span>{t.scenarioStudio.studioTab}</span>
              </button>
              <button
                onClick={() => setActiveTab('report')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'report' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText size={12} />
                <span>{t.scenarioStudio.reportTab}</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className={`p-2 rounded-xl border transition-all ${
                isDark
                  ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
              }`}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {activeTab === 'studio' ? (
          <div className="pt-4 space-y-4">
            {/* Import / Share Lab Code Bar */}
            <div
              className={`rounded-2xl border p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 ${
                isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <input
                  type="text"
                  value={importCode}
                  onChange={(e) => setImportCode(e.target.value)}
                  placeholder="Paste BC1-... Lab Code or Share URL"
                  className={`flex-1 min-w-0 px-3 py-1.5 rounded-xl border text-xs font-mono outline-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-700 text-slate-200 placeholder-slate-500'
                      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                  }`}
                />
                <button
                  onClick={handleImport}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shrink-0 transition-all"
                >
                  <Upload size={12} />
                  <span>Import</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={handleCopyCode}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 text-xs font-bold hover:bg-cyan-500/25 transition-all"
                >
                  {copiedCode ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copiedCode ? 'Copied Code!' : 'Copy Lab Code'}</span>
                </button>
                <button
                  onClick={handleCopyShareUrl}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-bold hover:bg-emerald-500/25 transition-all"
                >
                  {copiedUrl ? <Check size={12} /> : <Link2 size={12} />}
                  <span>{copiedUrl ? 'Copied URL!' : 'Share Link'}</span>
                </button>
              </div>
            </div>

            {importFeedback && (
              <div
                className={`text-xs font-mono px-3 py-1.5 rounded-xl border ${
                  importFeedback.ok
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                }`}
              >
                {importFeedback.msg}
              </div>
            )}

            {/* 2-Column Parameter Studio */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Environment & Pathogen Sliders */}
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  isDark ? 'bg-slate-900/65 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Initial Conditions
                  </span>
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${difficultyStyles}`}>
                    {difficulty}
                  </span>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-400">Scenario Title</label>
                  <input
                    type="text"
                    value={config.title}
                    onChange={(e) => setConfig({ ...config, title: e.target.value })}
                    className={`mt-1 w-full px-3 py-1.5 rounded-xl border text-xs font-semibold outline-none ${
                      isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                {[
                  { key: 'glucose' as const, label: 'Glucose', min: 10, max: 150, step: 5, unit: 'mM', color: 'accent-emerald-500' },
                  { key: 'oxygen' as const, label: 'Oxygen (O2)', min: 10, max: 120, step: 5, unit: '%', color: 'accent-cyan-500' },
                  { key: 'temperature' as const, label: 'Temperature', min: 18, max: 98, step: 1, unit: '°C', color: 'accent-amber-500' },
                  { key: 'osmolarity' as const, label: 'Osmolarity', min: 150, max: 450, step: 10, unit: 'mOsm', color: 'accent-indigo-500' },
                  { key: 'virionCount' as const, label: 'Virion Outbreak', min: 0, max: 35, step: 1, unit: 'virions', color: 'accent-rose-500' }
                ].map((slider) => (
                  <div key={slider.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span>{slider.label}</span>
                      <span className="font-bold">
                        {config[slider.key]} {slider.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={config[slider.key]}
                      onChange={(e) => setConfig({ ...config, [slider.key]: Number(e.target.value) })}
                      className={`w-full cursor-pointer ${slider.color}`}
                    />
                  </div>
                ))}
              </div>

              {/* Right Column: Mode, Genetics & Objective */}
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  isDark ? 'bg-slate-900/65 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  Mode &amp; Win Objectives
                </span>

                <div>
                  <label className="text-[11px] font-semibold text-slate-400">Simulation Mode</label>
                  <select
                    value={config.simulationMode}
                    onChange={(e) => setConfig({ ...config, simulationMode: e.target.value as CustomSimulationMode })}
                    className={`mt-1 w-full px-3 py-1.5 rounded-xl border text-xs font-semibold outline-none ${
                      isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="sandbox">Cell Sandbox (100×)</option>
                    <option value="dna_lab">DNA Codon Lab (1000×)</option>
                    <option value="immune_defense">Immune Defense Warfare</option>
                    <option value="tissue_swarm">Multi-Cell Tissue Swarm</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-400">Active Gene</label>
                  <select
                    value={config.geneId}
                    onChange={(e) => setConfig({ ...config, geneId: e.target.value })}
                    className={`mt-1 w-full px-3 py-1.5 rounded-xl border text-xs font-semibold outline-none ${
                      isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    {PRESET_GENES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.symbol} — {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-400">Win Objective</label>
                  <select
                    value={config.objectiveType}
                    onChange={(e) => setConfig({ ...config, objectiveType: e.target.value as CustomObjectiveType })}
                    className={`mt-1 w-full px-3 py-1.5 rounded-xl border text-xs font-semibold outline-none ${
                      isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="survive_atp">Survive Duration with Target ATP</option>
                    <option value="clear_virions">Clear All Extracellular Virions</option>
                    <option value="tissue_integrity">Maintain Tissue Integrity ≥ 70%</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-400">Duration (sec)</label>
                    <input
                      type="number"
                      min={10}
                      max={300}
                      value={config.targetDurationSec}
                      onChange={(e) => setConfig({ ...config, targetDurationSec: Number(e.target.value) })}
                      className={`mt-1 w-full px-3 py-1.5 rounded-xl border text-xs font-mono outline-none ${
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-400">Target ATP</label>
                    <input
                      type="number"
                      min={20}
                      max={100}
                      value={config.targetAtp}
                      onChange={(e) => setConfig({ ...config, targetAtp: Number(e.target.value) })}
                      className={`mt-1 w-full px-3 py-1.5 rounded-xl border text-xs font-mono outline-none ${
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div className={`rounded-xl border p-2.5 text-[10px] font-mono break-all ${isDark ? 'bg-slate-950 border-slate-800 text-cyan-400' : 'bg-white border-slate-200 text-cyan-700'}`}>
                  <span className="text-slate-400 block mb-0.5">Live Lab Code:</span>
                  {labCode}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => {
                  audioSynth.playMitosisCelebration();
                  hapticService.trigger('medium');
                  onLaunchScenario(config);
                  onClose();
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-500 hover:brightness-110 text-slate-950 font-extrabold text-sm shadow-lg shadow-cyan-500/25 transition-all active:scale-95"
              >
                <Play size={15} className="fill-slate-950" />
                <span>Launch Custom Mission</span>
              </button>
            </div>
          </div>
        ) : (
          /* Lab Report Preview & Export */
          <div className="pt-4 space-y-4">
            <div className="no-print flex flex-wrap items-center justify-end gap-2">
              <button
                onClick={() => {
                  downloadReportJson(reportData);
                  audioSynth.playOpticalClick(1);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                  isDark
                    ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                }`}
              >
                <Download size={14} />
                <span>Download JSON</span>
              </button>

              <button
                onClick={() => {
                  audioSynth.playOpticalClick(2);
                  window.print();
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:brightness-110 text-white text-xs font-bold shadow-md transition-all"
              >
                <Printer size={14} />
                <span>Print / Save as PDF</span>
              </button>
            </div>

            {/* Publication-Style Clinical White/Slate Report */}
            <div
              id="biocraft-print-report"
              className="rounded-2xl border border-slate-300 bg-white text-slate-900 p-5 sm:p-7 shadow-inner space-y-5"
            >
              {/* Crest Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-slate-900 pb-4">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-700 font-bold">
                    BioCraft Cellular &amp; Molecular Sandbox · Experiment Record
                  </div>
                  <h3 className="text-xl font-extrabold tracking-tight text-slate-950 mt-0.5">
                    {reportData.experimentTitle}
                  </h3>
                </div>
                <div className="text-right text-xs font-mono text-slate-600">
                  <div>{reportData.timestamp}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Code: {reportData.labCode.slice(0, 22)}...</div>
                </div>
              </div>

              {/* Initial vs Final Vitals Table */}
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2">
                  1. Cellular Vitals Comparison
                </h4>
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 text-left">
                      <th className="p-2 border border-slate-300">Parameter</th>
                      <th className="p-2 border border-slate-300">Initial Condition</th>
                      <th className="p-2 border border-slate-300">Final / Live Reading</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    <tr>
                      <td className="p-2 border border-slate-300 font-sans font-semibold">Glucose</td>
                      <td className="p-2 border border-slate-300">{reportData.initialVitals.glucose} mM</td>
                      <td className="p-2 border border-slate-300">{reportData.finalVitals.glucose} mM</td>
                    </tr>
                    <tr>
                      <td className="p-2 border border-slate-300 font-sans font-semibold">Oxygen (O2)</td>
                      <td className="p-2 border border-slate-300">{reportData.initialVitals.oxygen}%</td>
                      <td className="p-2 border border-slate-300">{reportData.finalVitals.oxygen}%</td>
                    </tr>
                    <tr>
                      <td className="p-2 border border-slate-300 font-sans font-semibold">Temperature</td>
                      <td className="p-2 border border-slate-300">{reportData.initialVitals.temperature}°C</td>
                      <td className="p-2 border border-slate-300">{reportData.finalVitals.temperature}°C</td>
                    </tr>
                    <tr>
                      <td className="p-2 border border-slate-300 font-sans font-semibold">Osmolarity</td>
                      <td className="p-2 border border-slate-300">{reportData.initialVitals.osmolarity} mOsm</td>
                      <td className="p-2 border border-slate-300">{reportData.finalVitals.osmolarity} mOsm</td>
                    </tr>
                    <tr>
                      <td className="p-2 border border-slate-300 font-sans font-semibold">ATP Energy / pH / Viral Load</td>
                      <td className="p-2 border border-slate-300">—</td>
                      <td className="p-2 border border-slate-300">
                        ATP: {reportData.finalVitals.atp} | pH: {reportData.finalVitals.ph} | Viral: {reportData.finalVitals.viralLoad}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Genetics & Protein Folding */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                    2. Active Genetic Sequence &amp; Folding
                  </h4>
                  <div className="text-xs space-y-1 font-mono">
                    <div><strong>Gene:</strong> {reportData.genetics.activeGeneId}</div>
                    <div className="break-all"><strong>mRNA:</strong> {reportData.genetics.mRnaSequence}</div>
                    <div><strong>Polypeptide:</strong> {reportData.genetics.polypeptideChain}</div>
                    <div>
                      <strong>Folding Stability:</strong> {reportData.genetics.foldingStability}% ({reportData.genetics.foldingStatus})
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                    3. Bio-Dex Traits &amp; BioPilot Diagnosis
                  </h4>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {reportData.traitsUnlocked.length > 0 ? (
                      reportData.traitsUnlocked.map((t) => (
                        <span key={t} className="px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 text-[10px] font-bold">
                          {t}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">Baseline Wildtype Strain</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    <strong>BioPilot Summary:</strong> {reportData.bioPilotSummary}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
