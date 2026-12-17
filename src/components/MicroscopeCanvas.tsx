/**
 * MicroscopeCanvas.tsx
 * Dual-Layer High-Performance Biological Viewport:
 * Layer 1: Three.js 3D WebGL Renderer with Volumetric Organelles, 3D Soft-Body Mesh, 3D DNA & Viruses
 * Layer 2: 2D HTML5 HUD Canvas with 3D-Projected Real-Time Tracking Callout Annotations & Reticle
 */

import React, { useEffect, useRef, useState } from 'react';
import { Bio3DRenderer, GraphicsQualityMode, OpticalFilterMode, SliceAxis } from '../engine/Bio3DRenderer';
import { CellPhysicsEngine } from '../engine/CellPhysicsEngine';
import { MetabolicState } from '../engine/MetabolicSimulator';
import { ImmuneSystemEngine } from '../engine/ImmuneSystemEngine';
import { BioPilotDiagnosis } from '../engine/BioPilotDiagnostics';
import { audioSynth } from '../engine/OrganicAudioSynth';
import { hapticFeedback } from '../services/HapticService';
import {
  Tag,
  Sun,
  Sparkles,
  Contrast,
  Scan,
  Scissors,
  RotateCcw,
  Activity,
  AlertTriangle,
  ShieldAlert,
  ChevronDown,
  X
} from 'lucide-react';
import { OrganelleId } from './OrganelleInspectorModal';
import { useLanguage } from '../context/LanguageContext';

interface MicroscopeCanvasProps {
  physicsEngine: CellPhysicsEngine;
  metabolicState: MetabolicState;
  immuneEngine: ImmuneSystemEngine;
  geneticsInfo: {
    gfpActive: boolean;
    flagellinActive: boolean;
    isSickleCell: boolean;
    isThermostable: boolean;
  };
  zoomScale: number; // 10, 100, 1000
  activeMode: string;
  theme: 'dark' | 'light';
  onInspectOrganelle?: (organelleId: OrganelleId) => void;
  opticalFilter: OpticalFilterMode;
  onChangeOpticalFilter: (filter: OpticalFilterMode) => void;
  sliceEnabled: boolean;
  sliceAxis: SliceAxis;
  sliceOffset: number;
  onToggleSlice: () => void;
  onChangeSliceAxis: (axis: SliceAxis) => void;
  onChangeSliceOffset: (offset: number) => void;
  onResetSlice: () => void;
  diagnosis: BioPilotDiagnosis;
  bottomOffsetClass?: string;
  cleavageFlashKey?: number;
  qualityMode?: GraphicsQualityMode;
}

export const MicroscopeCanvas: React.FC<MicroscopeCanvasProps> = ({
  physicsEngine,
  metabolicState,
  immuneEngine,
  geneticsInfo,
  zoomScale,
  activeMode,
  theme,
  onInspectOrganelle,
  opticalFilter,
  onChangeOpticalFilter,
  sliceEnabled,
  sliceAxis,
  sliceOffset,
  onToggleSlice,
  onChangeSliceAxis,
  onChangeSliceOffset,
  onResetSlice,
  diagnosis,
  bottomOffsetClass = 'bottom-16',
  cleavageFlashKey = 0,
  qualityMode = 'high'
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { t, dir } = useLanguage();
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Bio3DRenderer | null>(null);
  const [showCallouts, setShowCallouts] = useState<boolean>(true);
  const [isBioPilotOpen, setIsBioPilotOpen] = useState<boolean>(false);
  const badgeClickTargetsRef = useRef<Array<{ id: string; x: number; y: number; w: number; h: number }>>([]);

  // Keep fresh refs so the requestAnimationFrame loop never reads stale closures
  const physicsEngineRef = useRef(physicsEngine);
  const metabolicStateRef = useRef(metabolicState);
  const immuneEngineRef = useRef(immuneEngine);
  const geneticsInfoRef = useRef(geneticsInfo);
  const activeModeRef = useRef(activeMode);
  const themeRef = useRef(theme);
  const zoomScaleRef = useRef(zoomScale);
  const showCalloutsRef = useRef(showCallouts);

  physicsEngineRef.current = physicsEngine;
  metabolicStateRef.current = metabolicState;
  immuneEngineRef.current = immuneEngine;
  geneticsInfoRef.current = geneticsInfo;
  activeModeRef.current = activeMode;
  themeRef.current = theme;
  zoomScaleRef.current = zoomScale;
  showCalloutsRef.current = showCallouts;

  // Initialize 3D Three.js Renderer
  useEffect(() => {
    if (!containerRef.current) return;

    const renderer3D = new Bio3DRenderer(containerRef.current, qualityMode);
    rendererRef.current = renderer3D;
    renderer3D.setTheme(themeRef.current);

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      renderer3D.resize(w, h);

      if (overlayCanvasRef.current) {
        overlayCanvasRef.current.width = w;
        overlayCanvasRef.current.height = h;
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastTime) / 1000);
      lastTime = now;

      // Update 3D Scene using fresh refs
      renderer3D.update(
        dt,
        physicsEngineRef.current,
        metabolicStateRef.current,
        immuneEngineRef.current,
        geneticsInfoRef.current,
        activeModeRef.current
      );

      // Render 2D Annotations
      draw2DOverlay();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer3D.dispose();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setZoom(zoomScale);
    }
  }, [zoomScale]);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setTheme(theme);
    }
  }, [theme]);

  useEffect(() => {
    if (cleavageFlashKey > 0 && rendererRef.current) {
      rendererRef.current.triggerCleavageFlash();
    }
  }, [cleavageFlashKey]);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setOpticalFilter(opticalFilter);
    }
  }, [opticalFilter]);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setQualityMode(qualityMode);
    }
  }, [qualityMode]);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setSliceState(sliceEnabled, sliceAxis, sliceOffset);
    }
  }, [sliceEnabled, sliceAxis, sliceOffset]);

  /**
   * Draws 2D Scientific Overlay:
   * Uses actual 3D world projected organelle coordinates to draw leader lines outward!
   */
  const draw2DOverlay = () => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const isDark = themeRef.current === 'dark';
    const curPhysics = physicsEngineRef.current;
    const curActiveMode = activeModeRef.current;
    const curShowCallouts = showCalloutsRef.current;

    ctx.save();

    // 1. Subtle Microscope Crosshairs & Reticle (Only in cellular/macro)
    const curZoom = rendererRef.current ? rendererRef.current.currentZoom : zoomScaleRef.current;
    const isNanoscale = curZoom >= 300 || curActiveMode === 'dna_lab';

    if (!isNanoscale) {
      ctx.strokeStyle = isDark ? 'rgba(6, 182, 212, 0.12)' : 'rgba(2, 132, 199, 0.20)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * 0.38, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDark ? 'rgba(6, 182, 212, 0.08)' : 'rgba(2, 132, 199, 0.15)';
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy);
      ctx.lineTo(cx + 20, cy);
      ctx.moveTo(cx, cy - 20);
      ctx.lineTo(cx, cy + 20);
      ctx.stroke();
    }

    // 2. Real-Time 3D-to-2D Projected Organelle Callouts (STRICTLY Cellular Scale Only)
    if (
      curShowCallouts &&
      curZoom >= 40 &&
      curZoom <= 260 &&
      !isNanoscale &&
      !curPhysics.isBurst &&
      rendererRef.current
    ) {
      const callouts = rendererRef.current.projectedCallouts;
      const nextBadges: Array<{ id: string; x: number; y: number; w: number; h: number }> = [];
      const isNarrow = w < 640;
      const maxCallouts = isNarrow ? 4 : callouts.length;
      const padX = 8;
      const minY = 64;
      const maxY = Math.max(minY + 30, h - 84);
      const badgeWidth = isNarrow ? 96 : 114;
      const badgeHeight = isNarrow ? 22 : 24;

      let renderedCount = 0;
      for (let i = 0; i < callouts.length && renderedCount < maxCallouts; i++) {
        const item = callouts[i];
        if (!item.visible) continue;

        // Calculate outward direction vector from screen center to organelle point
        const dx = item.screenX - cx;
        const dy = item.screenY - cy;
        const angle = Math.atan2(dy, dx);

        // Leader line elbow extending outward away from center
        const elbowDist = isNarrow ? 24 : 35;
        const elbowX = item.screenX + Math.cos(angle) * elbowDist;
        const elbowY = item.screenY + Math.sin(angle) * elbowDist;

        const rawBadgeX = dx >= 0 ? elbowX + 4 : elbowX - badgeWidth - 4;
        const rawBadgeY = elbowY - badgeHeight / 2;

        // Clamp badge within safe viewport bounds so labels never clip off narrow phone screens
        const badgeX = Math.max(padX, Math.min(w - badgeWidth - padX, rawBadgeX));
        let badgeY = Math.max(minY, Math.min(maxY - badgeHeight, rawBadgeY));

        // Nudge vertically if overlapping an already-placed badge
        for (const prev of nextBadges) {
          const overlapsX = badgeX < prev.x + prev.w + 4 && badgeX + badgeWidth + 4 > prev.x;
          const overlapsY = badgeY < prev.y + prev.h + 4 && badgeY + badgeHeight + 4 > prev.y;
          if (overlapsX && overlapsY) {
            badgeY = Math.max(minY, Math.min(maxY - badgeHeight, prev.y + prev.h + 6));
          }
        }

        const lineEndX = dx >= 0 ? badgeX : badgeX + badgeWidth;
        const lineEndY = badgeY + badgeHeight / 2;

        // Draw Leader line
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 1;
        ctx.globalAlpha = isDark ? 0.65 : 0.85;

        // Anchor circle on organelle
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(item.screenX, item.screenY, 3, 0, Math.PI * 2);
        ctx.fill();

        // Elbow line
        ctx.beginPath();
        ctx.moveTo(item.screenX, item.screenY);
        ctx.lineTo(elbowX, elbowY);
        ctx.lineTo(lineEndX, lineEndY);
        ctx.stroke();

        // Badge pill background
        ctx.save();
        nextBadges.push({ id: item.id, x: badgeX, y: badgeY, w: badgeWidth, h: badgeHeight });
        renderedCount++;

        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeWidth, badgeHeight, 6);
        ctx.fill();
        ctx.stroke();

        // Label Tag Text inside badge
        ctx.font = isNarrow ? '600 9px Inter, sans-serif' : '600 10px Inter, sans-serif';
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'left';
        ctx.fillText(item.name, badgeX + 5, badgeY + (isNarrow ? 9 : 10), badgeWidth - 10);

        ctx.font = isNarrow ? '500 7.5px monospace' : '500 8.5px monospace';
        ctx.fillStyle = item.color;
        ctx.fillText(item.detail, badgeX + 5, badgeY + (isNarrow ? 18 : 20), badgeWidth - 10);
        ctx.restore();
      }

      badgeClickTargetsRef.current = nextBadges;
    } else {
      badgeClickTargetsRef.current = [];
    }

    // 3. Render Lysis Debris Explosions if Burst (Only on cellular view)
    if (curPhysics.isBurst && !isNanoscale && curZoom < 280) {
      for (const d of curPhysics.burstDebris) {
        ctx.fillStyle = d.color;
        ctx.globalAlpha = Math.max(0, d.life);
        ctx.beginPath();
        ctx.arc(cx + d.x * 0.8, cy + d.y * 0.8, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 15px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CRITICAL CELLULAR LYSIS (NECROSIS) — MEMBRANE RUPTURED', cx, cy - 110);
    }

    // 4. Render Apoptotic Caspase-Cascade Particles (Only on cellular view)
    if (curPhysics.isApoptotic && !isNanoscale && curZoom < 280) {
      for (const p of curPhysics.caspaseParticles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath();
        ctx.arc(cx + p.x * 0.8, cy + p.y * 0.8, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `PROGRAMMED APOPTOSIS — CASPASE CASCADE (${Math.round(curPhysics.apoptosisProgress * 100)}%)`,
        cx,
        cy - 110
      );
    }

    ctx.restore();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Check if clicked an organelle badge
    const clickedBadge = badgeClickTargetsRef.current.find(b =>
      clickX >= b.x && clickX <= b.x + b.w && clickY >= b.y && clickY <= b.y + b.h
    );

    if (clickedBadge && onInspectOrganelle) {
      const idMap: Record<string, OrganelleId> = {
        nuc: 'nucleus',
        mito: 'mitochondria',
        golgi: 'golgi',
        lyso: 'lysosome',
        flag: 'membrane'
      };
      const orgId = idMap[clickedBadge.id] || 'mitochondria';
      audioSynth.playAtpChime(1.1);
      onInspectOrganelle(orgId);
      return;
    }

    const px = e.clientX - rect.left - rect.width / 2;
    const py = e.clientY - rect.top - rect.height / 2;

    const hit = physicsEngine.handlePointerDown(px, py);
    if (hit) {
      audioSynth.playMembraneStretch(0.6);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const moveX = e.clientX - rect.left;
    const moveY = e.clientY - rect.top;

    const isHoveringBadge = badgeClickTargetsRef.current.some(b =>
      moveX >= b.x && moveX <= b.x + b.w && moveY >= b.y && moveY <= b.y + b.h
    );
    e.currentTarget.style.cursor = isHoveringBadge ? 'pointer' : 'crosshair';

    const px = e.clientX - rect.left - rect.width / 2;
    const py = e.clientY - rect.top - rect.height / 2;
    physicsEngine.handlePointerMove(px, py);
  };

  const handlePointerUp = () => {
    physicsEngine.handlePointerUp();
  };

  const isDark = theme === 'dark';

  const filterButtons: Array<{
    id: OpticalFilterMode;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    ringClass: string;
    activeClass: string;
  }> = [
    {
      id: 'brightfield',
      label: 'Bright',
      icon: Sun,
      ringClass: 'ring-cyan-400/60',
      activeClass: isDark
        ? 'bg-cyan-500/25 text-cyan-300 border-cyan-400/60'
        : 'bg-cyan-600 text-white border-cyan-600'
    },
    {
      id: 'fluorescence',
      label: 'Fluoro',
      icon: Sparkles,
      ringClass: 'ring-emerald-400/70',
      activeClass: isDark
        ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/60'
        : 'bg-emerald-600 text-white border-emerald-600'
    },
    {
      id: 'phase_contrast',
      label: 'Phase',
      icon: Contrast,
      ringClass: 'ring-sky-400/60',
      activeClass: isDark
        ? 'bg-sky-500/25 text-sky-200 border-sky-400/60'
        : 'bg-slate-700 text-white border-slate-700'
    },
    {
      id: 'sem',
      label: 'SEM',
      icon: Scan,
      ringClass: 'ring-slate-300/60',
      activeClass: isDark
        ? 'bg-slate-200/20 text-slate-100 border-slate-300/60'
        : 'bg-slate-900 text-white border-slate-900'
    }
  ];

  const diagSeverityStyles = {
    optimal: isDark
      ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
      : 'bg-emerald-50/95 border-emerald-500/50 text-emerald-800',
    warning: isDark
      ? 'bg-amber-950/85 border-amber-500/50 text-amber-300'
      : 'bg-amber-50/95 border-amber-500/60 text-amber-800',
    critical: isDark
      ? 'bg-rose-950/90 border-rose-500/70 text-rose-300 animate-pulse'
      : 'bg-rose-50/95 border-rose-500 text-rose-800 animate-pulse'
  }[diagnosis.severity];

  const DiagIcon =
    diagnosis.severity === 'critical'
      ? ShieldAlert
      : diagnosis.severity === 'warning'
      ? AlertTriangle
      : Activity;

  const sliceDepthPercent = Math.round(((1 - sliceOffset) / 2) * 100);
  const sliceMicrons = (((1 - sliceOffset) / 2) * 18.0).toFixed(1);

  return (
    <div
      dir="ltr"
      className={`relative w-full h-full overflow-hidden select-none transition-colors duration-300 ${
      isDark ? 'bg-[#030712]' : 'bg-[#f8fafc]'
    }`}>
      {/* 3D WebGL Three.js Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* 2D Scientific HUD Canvas Overlay */}
      <canvas
        ref={overlayCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="absolute inset-0 w-full h-full pointer-events-auto cursor-crosshair"
      />

      {/* Lens Vignette */}
      <div className={`absolute inset-0 pointer-events-none ${
        isDark ? 'microscope-overlay' : 'opacity-20'
      }`} />

      {/* Scanning Electron Microscope (SEM) Scanline & Vignette Overlay */}
      {opticalFilter === 'sem' && (
        <div
          className="absolute inset-0 pointer-events-none z-10 opacity-45"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 3px), radial-gradient(circle at center, transparent 48%, rgba(2,6,23,0.88) 100%)'
          }}
        />
      )}

      {/* Floating Center Indicator: Magnification Scale, Annotation Toggle & BioPilot Pill */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 pointer-events-auto max-w-[calc(100vw-24px)]">
        <div className="flex items-center justify-center flex-nowrap gap-1.5 sm:gap-2">
          <div className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] sm:text-[11px] font-mono shadow-lg backdrop-blur-md ${
            isDark
              ? 'bg-slate-950/85 border-cyan-500/30 text-cyan-400'
              : 'bg-white/95 border-cyan-600/40 text-cyan-800'
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            <span>{zoomScale.toFixed(0)}× ({zoomScale <= 25 ? 'Macro' : zoomScale <= 280 ? 'Cellular' : 'Nanoscale'})</span>
          </div>

          {/* Toggle Callouts Button */}
          <button
            onClick={() => {
              setShowCallouts(!showCallouts);
              audioSynth.playNucleotideClick('A');
              hapticFeedback('light');
            }}
            title={showCallouts ? 'Hide Organelle Labels' : 'Show Organelle Labels'}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10px] sm:text-[11px] font-mono font-bold transition-all shadow-md backdrop-blur-md ${
              showCallouts
                ? isDark
                  ? 'bg-cyan-950/80 border-cyan-400 text-cyan-300'
                  : 'bg-cyan-100 border-cyan-500 text-cyan-900'
                : isDark
                ? 'bg-slate-900/80 border-slate-700 text-slate-400'
                : 'bg-slate-100 border-slate-300 text-slate-600'
            }`}
          >
            <Tag size={11} />
            <span className="sm:hidden">{showCallouts ? 'Labels' : 'Hidden'}</span>
            <span className="hidden sm:inline">{showCallouts ? 'Labels ON' : 'Labels OFF'}</span>
          </button>

          {/* BioPilot Live Diagnostic Pill */}
          <button
            onClick={() => {
              setIsBioPilotOpen((prev) => !prev);
              audioSynth.playOpticalClick(0);
              hapticFeedback('light');
            }}
            title="BioPilot Live Diagnostics"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] sm:text-[11px] font-mono font-bold transition-all shadow-md backdrop-blur-md ${diagSeverityStyles}`}
          >
            <DiagIcon size={12} className="shrink-0" />
            <span className="truncate max-w-[140px] sm:max-w-none">{diagnosis.shortLabel}</span>
            <ChevronDown size={11} className={`shrink-0 transition-transform ${isBioPilotOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Expandable BioPilot Insight Card */}
        {isBioPilotOpen && (
          <div
            dir={dir}
            onPointerDown={(e) => e.stopPropagation()}
            className={`w-[290px] sm:w-[360px] p-3.5 rounded-2xl border backdrop-blur-xl shadow-2xl transition-all ${
              dir === 'rtl' ? 'text-right' : 'text-left'
            } ${
              isDark
                ? 'bg-slate-950/95 border-cyan-500/35 text-slate-100'
                : 'bg-white/95 border-slate-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5">
                <DiagIcon
                  size={14}
                  className={
                    diagnosis.severity === 'critical'
                      ? 'text-rose-400'
                      : diagnosis.severity === 'warning'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }
                />
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                  {t.bioPilot.header}
                </span>
              </div>
              <button
                onClick={() => setIsBioPilotOpen(false)}
                className="p-0.5 rounded hover:bg-slate-500/20 text-slate-400"
                aria-label="Close BioPilot Insight"
              >
                <X size={13} />
              </button>
            </div>
            <div className="text-xs sm:text-sm font-bold mb-1">{diagnosis.condition}</div>
            <div
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold mb-2 ${
                isDark
                  ? 'bg-emerald-950/35 border-emerald-500/30 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <span className="font-bold uppercase text-[9px] font-mono mx-1">{t.bioPilot.whatThisMeans}</span>
              {t.bioPilot.tipsByShortLabel[diagnosis.shortLabel] ?? diagnosis.plainEnglishTip}
            </div>
            <p className={`text-[11px] leading-relaxed mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {diagnosis.rootCause}
            </p>
            <div
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-medium ${
                isDark
                  ? 'bg-cyan-950/40 border-cyan-500/30 text-cyan-300'
                  : 'bg-cyan-50 border-cyan-200 text-cyan-900'
              }`}
            >
              <span className="font-bold uppercase text-[9px] font-mono mx-1">{t.bioPilot.actionLabel}</span>
              {diagnosis.recommendedAction}
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Left: Optical Microscope Filter Pill Bar */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className={`absolute ${bottomOffsetClass} left-2.5 md:left-[124px] z-25 flex items-center gap-0.5 sm:gap-1 p-1 rounded-2xl border backdrop-blur-md shadow-xl transition-all duration-300 ${
          isDark
            ? 'bg-slate-950/85 border-cyan-500/30 text-slate-200'
            : 'bg-white/95 border-slate-300 text-slate-800'
        }`}
      >
        {filterButtons.map((btn, idx) => {
          const Icon = btn.icon;
          const isActive = opticalFilter === btn.id;
          return (
            <button
              key={btn.id}
              onClick={() => {
                onChangeOpticalFilter(btn.id);
                audioSynth.playOpticalClick(idx);
                hapticFeedback('light');
              }}
              title={`${btn.label} Optical Mode`}
              className={`flex items-center gap-1 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-xl border text-[10px] sm:text-[11px] font-mono font-bold transition-all active:scale-95 ${
                isActive
                  ? `${btn.activeClass} ring-2 ${btn.ringClass} shadow-md`
                  : isDark
                  ? 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon size={12} />
              <span>{btn.label}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom-Right: Interactive 3D Cross-Section Slicer Control */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className={`absolute ${bottomOffsetClass} right-2.5 md:right-[336px] z-25 flex flex-col items-end gap-1.5 transition-all duration-300`}
      >
        {sliceEnabled && (
          <div
            className={`w-56 sm:w-64 p-2.5 rounded-2xl border backdrop-blur-md shadow-2xl space-y-2 ${
              isDark
                ? 'bg-slate-950/90 border-cyan-500/40 text-slate-100'
                : 'bg-white/95 border-slate-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                Microtome Slicer
              </span>
              <span className="text-[10px] font-mono font-bold">
                {sliceDepthPercent}% ({sliceMicrons} μm)
              </span>
            </div>

            <input
              type="range"
              min={-1}
              max={1}
              step={0.02}
              value={sliceOffset}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onChange={(e) => onChangeSliceOffset(parseFloat(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer h-1.5 rounded-lg"
              aria-label="Cell Cross-Section Depth"
            />

            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                {(['x', 'y', 'z'] as SliceAxis[]).map((ax) => (
                  <button
                    key={ax}
                    onClick={() => {
                      onChangeSliceAxis(ax);
                      audioSynth.playOpticalClick(1);
                      hapticFeedback('medium');
                    }}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold uppercase border transition-all ${
                      sliceAxis === ax
                        ? 'bg-cyan-600 border-cyan-400 text-white shadow-sm'
                        : isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                        : 'bg-slate-100 border-slate-300 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {ax}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  onResetSlice();
                  audioSynth.playOpticalClick(0);
                  hapticFeedback('light');
                }}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border transition-all ${
                  isDark
                    ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400'
                    : 'bg-slate-100 border-slate-300 text-slate-700 hover:border-cyan-600'
                }`}
              >
                <RotateCcw size={10} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        <button
          onClick={() => {
            onToggleSlice();
            audioSynth.playOpticalClick(2);
            hapticFeedback('light');
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border text-[10px] sm:text-[11px] font-mono font-bold backdrop-blur-md shadow-xl transition-all active:scale-95 ${
            sliceEnabled
              ? 'bg-gradient-to-r from-cyan-600 to-teal-600 border-cyan-400 text-white ring-2 ring-cyan-400/50'
              : isDark
              ? 'bg-slate-950/85 border-cyan-500/30 text-cyan-300 hover:border-cyan-400/60'
              : 'bg-white/95 border-slate-300 text-cyan-800 hover:border-cyan-500'
          }`}
          title="Toggle 3D Cross-Section Slicer"
        >
          <Scissors size={12} />
          <span>Slice Cell</span>
        </button>
      </div>
    </div>
  );
};
