/**
 * TelemetryReplayModal.tsx
 * Experiment Time-Lapse Recorder & Interactive Telemetry Graph:
 * - Multi-series SVG Line Chart with toggleable metrics (ATP, pH, O2, Viral Load)
 * - Vertical dashed biological Event Markers
 * - Interactive Scrubber & Playhead (Play/Pause at 1x / 2x / 4x)
 * - 1-Click "Export CSV" raw time-series download
 */

import React, { useEffect, useMemo, useState } from 'react';
import { TelemetryRecorder, TelemetrySample } from '../engine/TelemetryRecorder';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { useLanguage } from '../context/LanguageContext';
import {
  X,
  Activity,
  Download,
  Play,
  Pause,
  Check
} from 'lucide-react';

interface TelemetryReplayModalProps {
  isOpen: boolean;
  onClose: () => void;
  recorder: TelemetryRecorder;
  theme: 'dark' | 'light';
}

type MetricKey = 'atp' | 'intracellularPh' | 'oxygen' | 'viralLoad';

interface MetricConfig {
  key: MetricKey;
  label: string;
  color: string;
  unit: string;
  normalize: (v: number) => number; // 0..100
  format: (v: number) => string;
}

const METRICS: MetricConfig[] = [
  {
    key: 'atp',
    label: 'ATP',
    color: '#facc15',
    unit: '',
    normalize: (v) => Math.max(0, Math.min(100, (v / 150) * 100)),
    format: (v) => `${v.toFixed(0)} ATP`,
  },
  {
    key: 'intracellularPh',
    label: 'pH',
    color: '#10b981',
    unit: '',
    normalize: (v) => Math.max(0, Math.min(100, ((v - 6.2) / 1.4) * 100)),
    format: (v) => `pH ${v.toFixed(2)}`,
  },
  {
    key: 'oxygen',
    label: 'O2',
    color: '#38bdf8',
    unit: '%',
    normalize: (v) => Math.max(0, Math.min(100, v)),
    format: (v) => `${v.toFixed(0)}% O2`,
  },
  {
    key: 'viralLoad',
    label: 'Viral Load',
    color: '#ef4444',
    unit: '',
    normalize: (v) => Math.max(0, Math.min(100, (v / 60) * 100)),
    format: (v) => `${v.toFixed(0)} / 60`,
  },
];

export const TelemetryReplayModal: React.FC<TelemetryReplayModalProps> = ({
  isOpen,
  onClose,
  recorder,
  theme
}) => {
  const isDark = theme === 'dark';
  const [visibleMetrics, setVisibleMetrics] = useState<Record<MetricKey, boolean>>({
    atp: true,
    intracellularPh: true,
    oxygen: true,
    viralLoad: true,
  });
  const [playheadIndex, setPlayheadIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [replaySpeed, setReplaySpeed] = useState<1 | 2 | 4>(1);
  const [exported, setExported] = useState<boolean>(false);
  const { t, dir } = useLanguage();

  const samples = recorder.samples;
  const events = recorder.events;

  // Snap playhead to latest sample when modal opens
  useEffect(() => {
    if (isOpen && samples.length > 0) {
      setPlayheadIndex(samples.length - 1);
      setIsPlaying(false);
    }
  }, [isOpen, samples.length]);

  // Replay timer
  useEffect(() => {
    if (!isOpen || !isPlaying || samples.length < 2) return;
    const intervalMs = Math.max(40, 500 / replaySpeed);
    const id = window.setInterval(() => {
      setPlayheadIndex((prev) => {
        if (prev >= samples.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isOpen, isPlaying, replaySpeed, samples.length]);

  const activeSample: TelemetrySample | null = useMemo(() => {
    if (samples.length === 0) return null;
    const idx = Math.max(0, Math.min(samples.length - 1, playheadIndex));
    return samples[idx];
  }, [samples, playheadIndex]);

  const nearbyEvents = useMemo(() => {
    if (!activeSample) return [];
    return events.filter((e) => Math.abs(e.t - activeSample.t) <= 2.0);
  }, [events, activeSample]);

  if (!isOpen) return null;

  const chartW = 720;
  const chartH = 240;
  const padX = 28;
  const padY = 20;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const minT = samples.length > 0 ? samples[0].t : 0;
  const maxT = samples.length > 1 ? samples[samples.length - 1].t : minT + 1;
  const spanT = Math.max(0.5, maxT - minT);

  const xForTime = (t: number) => padX + ((t - minT) / spanT) * innerW;

  const toggleMetric = (key: MetricKey) => {
    setVisibleMetrics((prev) => ({ ...prev, [key]: !prev[key] }));
    audioSynth.playOpticalClick(0);
  };

  const handleExport = () => {
    const ok = recorder.exportCsv();
    if (ok) {
      audioSynth.playAtpChime(1.15);
      setExported(true);
      setTimeout(() => setExported(false), 2500);
    }
  };

  const handleChartClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (samples.length < 2) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * chartW;
    const ratio = Math.max(0, Math.min(1, (relX - padX) / innerW));
    const idx = Math.round(ratio * (samples.length - 1));
    setPlayheadIndex(idx);
    setIsPlaying(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="telemetry-replay-modal-title"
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
            isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-slate-50'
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
              <Activity size={20} />
            </div>
            <div>
              <h2 id="telemetry-replay-modal-title" className="text-base sm:text-lg font-extrabold tracking-tight">
                {t.telemetryReplay.title}
              </h2>
              <p className="text-xs text-slate-400">
                500ms ring-buffer ({samples.length} / 240 samples · {events.length} events)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              disabled={samples.length === 0}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all disabled:opacity-40 ${
                exported
                  ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                  : isDark
                  ? 'bg-cyan-500/20 hover:bg-cyan-500/30 border-cyan-400/40 text-cyan-300'
                  : 'bg-cyan-600 hover:bg-cyan-700 border-cyan-600 text-white'
              }`}
            >
              {exported ? <Check size={14} /> : <Download size={14} />}
              <span>{exported ? 'Exported CSV' : t.telemetryReplay.exportCsv}</span>
            </button>

            <button
              onClick={onClose}
              aria-label={t.telemetryReplay.closeLabel}
              className={`p-2 rounded-xl border transition-all ${
                isDark
                  ? 'border-slate-700 hover:bg-slate-800 text-slate-400 hover:text-white'
                  : 'border-slate-300 hover:bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Metric Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {METRICS.map((m) => {
                const active = visibleMetrics[m.key];
                return (
                  <button
                    key={m.key}
                    onClick={() => toggleMetric(m.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-bold transition-all ${
                      active
                        ? isDark
                          ? 'bg-slate-900 border-slate-600 text-white shadow-sm'
                          : 'bg-slate-100 border-slate-400 text-slate-900 shadow-sm'
                        : 'opacity-45 border-transparent bg-slate-800/30 text-slate-400'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: m.color }}
                    />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {activeSample && (
              <span className="text-xs font-mono text-slate-400">
                t = <strong className={isDark ? 'text-cyan-300' : 'text-cyan-700'}>{activeSample.t.toFixed(1)}s</strong>
              </span>
            )}
          </div>

          {/* Multi-Series SVG Chart */}
          <div
            className={`rounded-2xl border p-2 sm:p-3 ${
              isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            {samples.length < 2 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400 font-mono">
                Collecting live telemetry samples... (wait 1–2 seconds)
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-52 sm:h-64 cursor-crosshair select-none"
                onClick={handleChartClick}
              >
                {/* Horizontal gridlines */}
                {[0, 25, 50, 75, 100].map((pct) => {
                  const y = padY + innerH - (pct / 100) * innerH;
                  return (
                    <g key={pct}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartW - padX}
                        y2={y}
                        stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.1)'}
                        strokeDasharray="3 3"
                      />
                      <text
                        x={4}
                        y={y + 3}
                        fontSize="9"
                        fill={isDark ? '#64748b' : '#64748b'}
                        fontFamily="monospace"
                      >
                        {pct}%
                      </text>
                    </g>
                  );
                })}

                {/* Event Marker Dashed Vertical Lines */}
                {events.map((evt) => {
                  const x = xForTime(evt.t);
                  return (
                    <g key={evt.id}>
                      <line
                        x1={x}
                        y1={padY}
                        x2={x}
                        y2={chartH - padY}
                        stroke={evt.color}
                        strokeWidth={1.2}
                        strokeDasharray="4 3"
                        opacity={0.75}
                      />
                      <circle cx={x} cy={padY + 4} r={3.5} fill={evt.color} />
                    </g>
                  );
                })}

                {/* Metric Polyline Curves */}
                {METRICS.map((m) => {
                  if (!visibleMetrics[m.key]) return null;
                  const pts = samples
                    .map((s) => {
                      const x = xForTime(s.t);
                      const norm = m.normalize(s[m.key]);
                      const y = padY + innerH - (norm / 100) * innerH;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <polyline
                      key={m.key}
                      fill="none"
                      stroke={m.color}
                      strokeWidth={2.2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={pts}
                    />
                  );
                })}

                {/* Playhead Line */}
                {activeSample && (
                  <line
                    x1={xForTime(activeSample.t)}
                    y1={padY - 4}
                    x2={xForTime(activeSample.t)}
                    y2={chartH - padY + 4}
                    stroke={isDark ? '#f8fafc' : '#0f172a'}
                    strokeWidth={1.8}
                  />
                )}
              </svg>
            )}
          </div>

          {/* Scrubber & Replay Speed Controls */}
          {samples.length >= 2 && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  if (playheadIndex >= samples.length - 1) {
                    setPlayheadIndex(0);
                  }
                  setIsPlaying(!isPlaying);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-black hover:brightness-110 transition-all"
              >
                {isPlaying ? <Pause size={13} /> : <Play size={13} className="fill-slate-950" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>

              <div
                className={`flex items-center rounded-xl border p-0.5 text-[11px] font-mono ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-300'
                }`}
              >
                {([1, 2, 4] as const).map((spd) => (
                  <button
                    key={spd}
                    onClick={() => setReplaySpeed(spd)}
                    className={`px-2 py-0.5 rounded-lg font-bold transition-all ${
                      replaySpeed === spd
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>

              <input
                type="range"
                min={0}
                max={samples.length - 1}
                value={playheadIndex}
                onChange={(e) => {
                  setIsPlaying(false);
                  setPlayheadIndex(Number(e.target.value));
                }}
                className="flex-1 min-w-[140px] accent-cyan-400 cursor-pointer"
              />
            </div>
          )}

          {/* Selected Timestamp Vitals Readout */}
          {activeSample && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {METRICS.map((m) => (
                <div
                  key={m.key}
                  className={`p-2.5 rounded-xl border ${
                    isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <span className="text-[10px] text-slate-400 block">{m.label}</span>
                  <span className="font-mono font-extrabold text-sm" style={{ color: m.color }}>
                    {m.format(activeSample[m.key])}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Event Markers Near Playhead */}
          {events.length > 0 && (
            <div>
              <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                {nearbyEvents.length > 0 ? 'Events Near Playhead' : 'Recorded Experiment Events'}
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {(nearbyEvents.length > 0 ? nearbyEvents : events.slice(-8)).map((evt) => (
                  <button
                    key={evt.id}
                    onClick={() => {
                      const idx = samples.findIndex((s) => s.t >= evt.t);
                      if (idx !== -1) {
                        setPlayheadIndex(idx);
                        setIsPlaying(false);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-mono transition-all ${
                      isDark
                        ? 'bg-slate-900/80 border-slate-700 hover:border-cyan-400 text-slate-200'
                        : 'bg-white border-slate-300 hover:border-cyan-500 text-slate-800'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: evt.color }}
                    />
                    <span className="font-bold">{evt.type}</span>
                    <span className="text-slate-400">@{evt.t.toFixed(1)}s</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
