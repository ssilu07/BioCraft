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
  X,
  Eye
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
  bottomOffsetStyle?: React.CSSProperties;
  cleavageFlashKey?: number;
  cleavageRungIndex?: number;
  qualityMode?: GraphicsQualityMode;
  isHubOpen?: boolean;
  isPausedByModal?: boolean;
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
  bottomOffsetStyle,
  cleavageFlashKey = 0,
  cleavageRungIndex = -1,
  qualityMode = 'high',
  isHubOpen = false,
  isPausedByModal = false
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { t, dir } = useLanguage();
  const overlaySvgRef = useRef<SVGSVGElement>(null);
  const reticleCircleRef = useRef<SVGCircleElement>(null);
  const reticleHLineRef = useRef<SVGLineElement>(null);
  const reticleVLineRef = useRef<SVGLineElement>(null);
  const calloutsLayerRef = useRef<SVGGElement>(null);
  const effectsLayerRef = useRef<SVGGElement>(null);
  const overlaySizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const lastReticleKeyRef = useRef<string>('');
  const rendererRef = useRef<Bio3DRenderer | null>(null);
  const [showCallouts, setShowCallouts] = useState<boolean>(true);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState<boolean>(false);
  const [isBioPilotOpen, setIsBioPilotOpen] = useState<boolean>(false);
  const [isContextLost, setIsContextLost] = useState<boolean>(false);
  const viewMenuRef = useRef<HTMLDivElement>(null);
  const hoveredCalloutIdRef = useRef<string | null>(null);
  const badgeClickTargetsRef = useRef<Array<{ id: string; x: number; y: number; w: number; h: number }>>([]);
  const tapStartRef = useRef<{ x: number; y: number; time: number; pointerId: number } | null>(null);
  const lastTapTimeRef = useRef<number>(0);

  // Keep fresh refs so the requestAnimationFrame loop never reads stale closures
  const physicsEngineRef = useRef(physicsEngine);
  const metabolicStateRef = useRef(metabolicState);
  const immuneEngineRef = useRef(immuneEngine);
  const geneticsInfoRef = useRef(geneticsInfo);
  const activeModeRef = useRef(activeMode);
  const themeRef = useRef(theme);
  const zoomScaleRef = useRef(zoomScale);
  const showCalloutsRef = useRef(showCallouts);
  const isHubOpenRef = useRef(isHubOpen);
  const isPausedByModalRef = useRef(isPausedByModal);
  const tRef = useRef(t);

  physicsEngineRef.current = physicsEngine;
  metabolicStateRef.current = metabolicState;
  immuneEngineRef.current = immuneEngine;
  geneticsInfoRef.current = geneticsInfo;
  activeModeRef.current = activeMode;
  themeRef.current = theme;
  zoomScaleRef.current = zoomScale;
  showCalloutsRef.current = showCallouts;
  isHubOpenRef.current = isHubOpen;
  isPausedByModalRef.current = isPausedByModal;
  tRef.current = t;

  // Close View menu cleanly on outside click or Escape
  useEffect(() => {
    if (!isViewMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (viewMenuRef.current && !viewMenuRef.current.contains(e.target as Node)) {
        setIsViewMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsViewMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [isViewMenuOpen]);

  // Initialize 3D Three.js Renderer
  useEffect(() => {
    if (!containerRef.current) return;

    const renderer3D = new Bio3DRenderer(containerRef.current, qualityMode);
    rendererRef.current = renderer3D;
    renderer3D.setContextLossHandler((lost) => setIsContextLost(lost));
    renderer3D.setTheme(themeRef.current);
    renderer3D.setAutoOrbit(isHubOpenRef.current);

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer3D.resize(w, h);
      overlaySizeRef.current = { w, h };
    };

    window.addEventListener('resize', handleResize);
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      resizeObserver.observe(containerRef.current);
    }
    handleResize();

    let animId: number | null = null;
    let lastTime = performance.now();
    let isDisposed = false;

    const loop = (now: number) => {
      if (isDisposed || document.hidden || isPausedByModalRef.current) {
        animId = null;
        return;
      }
      const dt = Math.min(0.033, Math.max(0, (now - lastTime) / 1000));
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

    const resumeLoop = () => {
      if (!isDisposed && !document.hidden && !isPausedByModalRef.current && animId === null) {
        lastTime = performance.now();
        animId = requestAnimationFrame(loop);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden || isPausedByModalRef.current) {
        if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      } else {
        resumeLoop();
      }
    };

    window.addEventListener('biocraft-resume-3d', resumeLoop);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (!document.hidden && !isPausedByModalRef.current) {
      animId = requestAnimationFrame(loop);
    }

    return () => {
      isDisposed = true;
      if (animId !== null) {
        cancelAnimationFrame(animId);
      }
      window.removeEventListener('biocraft-resume-3d', resumeLoop);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      renderer3D.dispose();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!isPausedByModal) {
      window.dispatchEvent(new Event('biocraft-resume-3d'));
    }
  }, [isPausedByModal]);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setAutoOrbit(isHubOpen);
    }
  }, [isHubOpen]);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setCalloutsEnabled(showCallouts && !isHubOpen);
    }
  }, [showCallouts, isHubOpen]);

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
      rendererRef.current.triggerCleavageFlash(cleavageRungIndex);
    }
  }, [cleavageFlashKey, cleavageRungIndex]);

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
   * Draws 2D Scientific Overlay using lightweight vector SVG (avoids Chromium 159
   * 2D canvas SharedImageBackingFactory / CONTEXT_LOST_WEBGL crashes on Android WebView).
   */
  const draw2DOverlay = () => {
    const svg = overlaySvgRef.current;
    const calloutsG = calloutsLayerRef.current;
    const effectsG = effectsLayerRef.current;
    if (!svg || !calloutsG || !effectsG) return;

    const { w, h } = overlaySizeRef.current;
    if (w <= 0 || h <= 0) return;

    const cx = w / 2;
    const cy = h / 2;
    const isDark = themeRef.current === 'dark';
    const curPhysics = physicsEngineRef.current;
    const curActiveMode = activeModeRef.current;
    const curShowCallouts = showCalloutsRef.current;
    const curZoom = rendererRef.current ? rendererRef.current.currentZoom : zoomScaleRef.current;
    const isNanoscale = curZoom >= 300 || curActiveMode === 'dna_lab';

    // 1. Subtle Microscope Crosshairs & Reticle (only update DOM attributes when changed)
    const showReticle = !isNanoscale && !isHubOpenRef.current;
    const reticleKey = showReticle ? `1:${w}x${h}:${isDark ? 'd' : 'l'}` : '0';
    if (
      reticleKey !== lastReticleKeyRef.current &&
      reticleCircleRef.current &&
      reticleHLineRef.current &&
      reticleVLineRef.current
    ) {
      lastReticleKeyRef.current = reticleKey;
      const disp = showReticle ? '' : 'none';
      reticleCircleRef.current.style.display = disp;
      reticleHLineRef.current.style.display = disp;
      reticleVLineRef.current.style.display = disp;
      if (showReticle) {
        const ringColor = isDark ? 'rgba(6, 182, 212, 0.14)' : 'rgba(2, 132, 199, 0.22)';
        const crossColor = isDark ? 'rgba(6, 182, 212, 0.10)' : 'rgba(2, 132, 199, 0.16)';
        reticleCircleRef.current.setAttribute('cx', String(cx));
        reticleCircleRef.current.setAttribute('cy', String(cy));
        reticleCircleRef.current.setAttribute('r', String(Math.min(w, h) * 0.38));
        reticleCircleRef.current.setAttribute('stroke', ringColor);

        reticleHLineRef.current.setAttribute('x1', String(cx - 20));
        reticleHLineRef.current.setAttribute('y1', String(cy));
        reticleHLineRef.current.setAttribute('x2', String(cx + 20));
        reticleHLineRef.current.setAttribute('y2', String(cy));
        reticleHLineRef.current.setAttribute('stroke', crossColor);

        reticleVLineRef.current.setAttribute('x1', String(cx));
        reticleVLineRef.current.setAttribute('y1', String(cy - 20));
        reticleVLineRef.current.setAttribute('x2', String(cx));
        reticleVLineRef.current.setAttribute('y2', String(cy + 20));
        reticleVLineRef.current.setAttribute('stroke', crossColor);
      }
    }

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    // 2. Real-Time 3D-to-2D Projected Organelle & DNA Lab Callouts
    const canShowCellularCallouts =
      curZoom >= 40 && curZoom <= 260 && !isNanoscale && !curPhysics.isBurst;
    const canShowNanoCallouts = isNanoscale;

    if (
      !isHubOpenRef.current &&
      rendererRef.current &&
      (canShowCellularCallouts || canShowNanoCallouts) &&
      (curShowCallouts || hoveredCalloutIdRef.current !== null)
    ) {
      const callouts = rendererRef.current.projectedCallouts;
      const curT = tRef.current;
      const curRpm = metabolicStateRef.current.atpSynthaseRpm;
      const getLocalized = (id: string, fallbackName: string, fallbackDetail: string) => {
        switch (id) {
          case 'nuc': return { name: curT.callouts.nucTitle, detail: curT.callouts.nucSub };
          case 'mito': return { name: curT.callouts.mitoTitle, detail: curT.callouts.mitoSub.replace('{rpm}', String(curRpm)) };
          case 'golgi': return { name: curT.callouts.golgiTitle, detail: curT.callouts.golgiSub };
          case 'lyso': return { name: curT.callouts.lysoTitle, detail: curT.callouts.lysoSub };
          case 'er': return { name: curT.callouts.erTitle, detail: curT.callouts.erSub };
          case 'flag': return { name: curT.callouts.flagTitle, detail: curT.callouts.flagSub };
          case 'dna_helix': return { name: curT.callouts.dnaHelixTitle, detail: curT.callouts.dnaHelixSub };
          case 'mrna': return { name: curT.callouts.mrnaTitle, detail: curT.callouts.mrnaSub };
          case 'ribosome': return { name: curT.callouts.ribosomeTitle, detail: curT.callouts.ribosomeSub };
          case 'protein': return { name: curT.callouts.proteinTitle, detail: curT.callouts.proteinSub };
          default: return { name: fallbackName, detail: fallbackDetail };
        }
      };

      const nextBadges: Array<{ id: string; x: number; y: number; w: number; h: number }> = [];
      const isNarrow = w < 640;
      const padX = 8;
      const minY = isNarrow ? 196 : isNanoscale ? 148 : 114;
      const maxY = isNanoscale
        ? Math.max(minY + 40, h - (isNarrow ? 265 : 225))
        : Math.max(minY + 40, h - 130);
      const badgeWidth = isNarrow ? 114 : 132;
      const badgeHeight = isNarrow ? 29 : 31;
      const colGap = badgeHeight + 8;

      const visibleItems = callouts.filter(
        (item) => item.visible && (curShowCallouts || item.id === hoveredCalloutIdRef.current)
      );

      const leftItems = visibleItems.filter((item) => item.screenX < cx).sort((a, b) => a.screenY - b.screenY);
      const rightItems = visibleItems.filter((item) => item.screenX >= cx).sort((a, b) => a.screenY - b.screenY);

      const placeColumn = (items: typeof visibleItems, isLeft: boolean) => {
        const placed: Array<{ item: (typeof visibleItems)[number]; x: number; y: number }> = [];
        const x = isLeft ? padX : w - badgeWidth - padX;
        let lastY = minY - colGap;
        for (const item of items) {
          let y = isNarrow
            ? Math.max(minY, Math.min(maxY - badgeHeight, item.screenY - badgeHeight / 2))
            : Math.max(minY, Math.min(maxY - badgeHeight, item.screenY - badgeHeight / 2));
          if (y < lastY + colGap) {
            y = lastY + colGap;
          }
          placed.push({ item, x, y });
          lastY = y;
        }
        // Pull back up if last badge exceeds maxY
        if (placed.length > 0 && placed[placed.length - 1].y + badgeHeight > maxY) {
          let curBottom = maxY - badgeHeight;
          for (let i = placed.length - 1; i >= 0; i--) {
            placed[i].y = Math.max(minY, Math.min(placed[i].y, curBottom));
            curBottom = placed[i].y - colGap;
          }
        }
        return placed;
      };

      const placedAll = [
        ...placeColumn(leftItems, true).map((p) => ({ ...p, isLeft: true })),
        ...placeColumn(rightItems, false).map((p) => ({ ...p, isLeft: false })),
      ];

      const parts: string[] = [];
      for (const { item, x: badgeX, y: badgeY, isLeft } of placedAll) {
        const loc = getLocalized(item.id, item.name, item.detail);
        const lineEndX = isLeft ? badgeX + badgeWidth : badgeX;
        const lineEndY = badgeY + badgeHeight / 2;
        const elbowX = isLeft ? lineEndX + (isNarrow ? 10 : 18) : lineEndX - (isNarrow ? 10 : 18);
        const bgFill = isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.97)';
        const titleColor = isDark ? '#f8fafc' : '#0f172a';
        const lineOpacity = isDark ? 0.72 : 0.88;

        nextBadges.push({ id: item.id, x: badgeX, y: badgeY, w: badgeWidth, h: badgeHeight });

        parts.push(
          `<circle cx="${item.screenX.toFixed(1)}" cy="${item.screenY.toFixed(1)}" r="3.5" fill="${item.color}" opacity="${lineOpacity}"/>`,
          `<polyline points="${item.screenX.toFixed(1)},${item.screenY.toFixed(1)} ${elbowX.toFixed(1)},${lineEndY.toFixed(1)} ${lineEndX.toFixed(1)},${lineEndY.toFixed(1)}" fill="none" stroke="${item.color}" stroke-width="1.2" opacity="${lineOpacity}"/>`,
          `<rect x="${badgeX.toFixed(1)}" y="${badgeY.toFixed(1)}" width="${badgeWidth}" height="${badgeHeight}" rx="7" fill="${bgFill}" stroke="${item.color}" stroke-width="1.2"/>`,
          `<text x="${(badgeX + 6).toFixed(1)}" y="${(badgeY + 12.5).toFixed(1)}" fill="${titleColor}" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">${esc(loc.name)}</text>`,
          `<text x="${(badgeX + 6).toFixed(1)}" y="${(badgeY + 23.5).toFixed(1)}" fill="${item.color}" font-size="8.7" font-weight="600" font-family="Inter, sans-serif">${esc(loc.detail)}</text>`
        );
      }

      badgeClickTargetsRef.current = nextBadges;
      const html = parts.join('');
      if (calloutsG.dataset.lastHtml !== html) {
        calloutsG.innerHTML = html;
        calloutsG.dataset.lastHtml = html;
      }
    } else {
      badgeClickTargetsRef.current = [];
      if (calloutsG.firstChild) {
        calloutsG.innerHTML = '';
        calloutsG.dataset.lastHtml = '';
      }
    }

    // 3. Render Lysis Debris & Apoptotic Caspase Particles (only when active)
    const showEffects = !isNanoscale && curZoom < 280 && (curPhysics.isBurst || curPhysics.isApoptotic);
    if (showEffects) {
      const fx: string[] = [];
      if (curPhysics.isBurst) {
        for (const d of curPhysics.burstDebris) {
          fx.push(
            `<circle cx="${(cx + d.x * 0.8).toFixed(1)}" cy="${(cy + d.y * 0.8).toFixed(1)}" r="3.5" fill="${d.color}" opacity="${Math.max(0, d.life).toFixed(2)}"/>`
          );
        }
        fx.push(
          `<text x="${cx}" y="${cy - 110}" text-anchor="middle" fill="#ef4444" font-size="14" font-weight="700" font-family="Inter, sans-serif">CRITICAL CELLULAR LYSIS (NECROSIS) — MEMBRANE RUPTURED</text>`
        );
      } else if (curPhysics.isApoptotic) {
        for (const p of curPhysics.caspaseParticles) {
          fx.push(
            `<circle cx="${(cx + p.x * 0.8).toFixed(1)}" cy="${(cy + p.y * 0.8).toFixed(1)}" r="${p.size.toFixed(1)}" fill="${p.color}" opacity="${Math.max(0, p.life).toFixed(2)}"/>`
          );
        }
        fx.push(
          `<text x="${cx}" y="${cy - 110}" text-anchor="middle" fill="#f59e0b" font-size="13" font-weight="700" font-family="Inter, sans-serif">PROGRAMMED APOPTOSIS — CASPASE CASCADE (${Math.round(curPhysics.apoptosisProgress * 100)}%)</text>`
        );
      }
      void SVG_NS;
      effectsG.innerHTML = fx.join('');
    } else if (effectsG.firstChild) {
      effectsG.innerHTML = '';
    }
  };

  const inspectByCalloutId = (calloutId: string) => {
    if (!onInspectOrganelle) return;
    const idMap: Record<string, OrganelleId> = {
      nuc: 'nucleus',
      mito: 'mitochondria',
      golgi: 'golgi',
      lyso: 'lysosome',
      er: 'er',
      flag: 'membrane',
      dna_helix: 'nucleus',
      mrna: 'nucleus',
      ribosome: 'er',
      protein: 'golgi',
    };
    const orgId = idMap[calloutId];
    if (!orgId) return;
    hapticFeedback('light');
    audioSynth.playAtpChime(1.1);
    onInspectOrganelle(orgId);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    tapStartRef.current = { x: clickX, y: clickY, time: performance.now(), pointerId: e.pointerId };

    const px = e.clientX - rect.left - rect.width / 2;
    const py = e.clientY - rect.top - rect.height / 2;

    const hit = physicsEngine.handlePointerDown(px, py);
    if (hit) {
      audioSynth.playMembraneStretch(0.6);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const moveX = e.clientX - rect.left;
    const moveY = e.clientY - rect.top;

    // Detect proximity to any projected organelle for clean single-label hover preview
    if (rendererRef.current && !isHubOpenRef.current) {
      let nearestId: string | null = null;
      let nearestDist = 44;
      for (const item of rendererRef.current.projectedCallouts) {
        if (!item.visible) continue;
        const d = Math.hypot(moveX - item.screenX, moveY - item.screenY);
        if (d < nearestDist) {
          nearestDist = d;
          nearestId = item.id;
        }
      }
      hoveredCalloutIdRef.current = nearestId;
    } else {
      hoveredCalloutIdRef.current = null;
    }

    const isHoveringBadge = badgeClickTargetsRef.current.some(b =>
      moveX >= b.x && moveX <= b.x + b.w && moveY >= b.y && moveY <= b.y + b.h
    );
    e.currentTarget.style.cursor = isHoveringBadge || hoveredCalloutIdRef.current ? 'pointer' : 'grab';

    const px = e.clientX - rect.left - rect.width / 2;
    const py = e.clientY - rect.top - rect.height / 2;
    physicsEngine.handlePointerMove(px, py);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    physicsEngine.handlePointerUp();

    const start = tapStartRef.current;
    tapStartRef.current = null;
    if (!start || start.pointerId !== e.pointerId || isHubOpenRef.current) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const upX = e.clientX - rect.left;
    const upY = e.clientY - rect.top;
    const moveDist = Math.hypot(upX - start.x, upY - start.y);
    const elapsed = performance.now() - start.time;

    // Only treat as a tap if finger moved < 10px and duration < 300ms
    if (moveDist < 10 && elapsed < 300) {
      // Double-tap resets camera view smoothly
      const now = performance.now();
      if (now - lastTapTimeRef.current < 280 && rendererRef.current) {
        lastTapTimeRef.current = 0;
        const isNano = zoomScaleRef.current >= 300 || activeModeRef.current === 'dna_lab';
        rendererRef.current.resetCamera(isNano);
        hapticFeedback('light');
        audioSynth.playOpticalClick(0);
        return;
      }
      lastTapTimeRef.current = now;

      // 1. Check callout badge tap
      const clickedBadge = badgeClickTargetsRef.current.find(
        (b) => upX >= b.x - 4 && upX <= b.x + b.w + 4 && upY >= b.y - 4 && upY <= b.y + b.h + 4
      );
      if (clickedBadge) {
        inspectByCalloutId(clickedBadge.id);
        return;
      }

      // 2. Direct 3D proximity tap-to-inspect (<= 44px from visible organelle)
      if (rendererRef.current) {
        let nearestId: string | null = null;
        let nearestDist = 44;
        for (const item of rendererRef.current.projectedCallouts) {
          if (!item.visible) continue;
          const d = Math.hypot(upX - item.screenX, upY - item.screenY);
          if (d <= nearestDist) {
            nearestDist = d;
            nearestId = item.id;
          }
        }
        if (nearestId) {
          inspectByCalloutId(nearestId);
        }
      }
    }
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
      label: t.view.bright,
      icon: Sun,
      ringClass: 'ring-cyan-400/60',
      activeClass: isDark
        ? 'bg-cyan-500/25 text-cyan-300 border-cyan-400/60'
        : 'bg-cyan-600 text-white border-cyan-600'
    },
    {
      id: 'fluorescence',
      label: t.view.fluoro,
      icon: Sparkles,
      ringClass: 'ring-emerald-400/70',
      activeClass: isDark
        ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400/60'
        : 'bg-emerald-600 text-white border-emerald-600'
    },
    {
      id: 'phase_contrast',
      label: t.view.phase,
      icon: Contrast,
      ringClass: 'ring-sky-400/60',
      activeClass: isDark
        ? 'bg-sky-500/25 text-sky-200 border-sky-400/60'
        : 'bg-slate-700 text-white border-slate-700'
    },
    {
      id: 'sem',
      label: t.view.sem,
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
      ? 'bg-rose-950/90 border-rose-500/70 text-rose-300 animate-status-soft'
      : 'bg-rose-50/95 border-rose-500 text-rose-800 animate-status-soft'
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
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ touchAction: 'none' }}
      className={`relative w-full h-full overflow-hidden select-none transition-colors duration-300 ${
      isDark ? 'bg-[#030712]' : 'bg-[#f8fafc]'
    }`}>
      {/* 3D WebGL Three.js Container */}
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full"
        style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden', touchAction: 'none' }}
      />

      {/* Non-destructive WebGL Context Recovery Overlay (never flashes over Lab Hub) */}
      {isContextLost && !isHubOpen && (
        <div
          role="status"
          aria-live="polite"
          className={`absolute inset-0 z-30 flex items-center justify-center backdrop-blur-md ${
            isDark ? 'bg-slate-950/80 text-slate-100' : 'bg-white/85 text-slate-900'
          }`}
        >
          <div
            className={`px-5 py-4 rounded-2xl border shadow-2xl flex items-center gap-3 ${
              isDark
                ? 'bg-slate-900/95 border-cyan-500/40'
                : 'bg-white border-cyan-500/50'
            }`}
          >
            <div className="w-5 h-5 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
            <div>
              <div className="text-sm font-extrabold">Restoring 3D Microscope…</div>
              <div className={`text-[11px] font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Rebuilding WebGL rendering context
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2D Scientific HUD Vector SVG Overlay — pointer-events-none so ALL touch drags reach the 3D WebGL canvas */}
      <svg
        ref={overlaySvgRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <circle ref={reticleCircleRef} fill="none" strokeWidth="1" style={{ display: 'none' }} />
        <line ref={reticleHLineRef} strokeWidth="1" style={{ display: 'none' }} />
        <line ref={reticleVLineRef} strokeWidth="1" style={{ display: 'none' }} />
        <g ref={calloutsLayerRef} />
        <g ref={effectsLayerRef} />
      </svg>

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

      {/* Collapsed In-Game Viewport Controls (hidden while Lab Hub is open) */}
      {!isHubOpen && (
        <>
          {/* Bottom-Left: Compact "View" Toggle Chip (Optical Filters, Labels Toggle & 3D Slicer) */}
          <div
            ref={viewMenuRef}
            dir={dir}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            style={bottomOffsetStyle}
            className={`fixed ${bottomOffsetStyle ? '' : bottomOffsetClass} start-2.5 sm:start-3 z-25 flex flex-col items-start gap-2 transition-all duration-300`}
          >
            {isViewMenuOpen && (
              <div
                role="dialog"
                aria-label={t.view.viewButton}
                className={`w-[min(17.5rem,calc(100vw-20px))] p-3 rounded-2xl border backdrop-blur-xl shadow-2xl space-y-3 ${
                  isDark
                    ? 'bg-slate-950/95 border-cyan-500/40 text-slate-100 eco-surface-dark'
                    : 'bg-white/97 border-slate-300 text-slate-900 eco-surface-light'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between pb-1 border-b border-slate-500/20">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                    {t.view.opticalMode}
                  </span>
                  <button
                    onClick={() => setIsViewMenuOpen(false)}
                    aria-label={t.hud.close}
                    className="p-0.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-500/20"
                  >
                    <X size={13} />
                  </button>
                </div>

                {/* Optical Filters */}
                <div className="grid grid-cols-2 gap-1.5">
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
                        className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-mono font-bold transition-all active:scale-95 ${
                          isActive
                            ? `${btn.activeClass} ring-2 ${btn.ringClass}`
                            : isDark
                            ? 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Icon size={13} />
                        <span>{btn.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Labels Toggle & Reset Camera */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => {
                      setShowCallouts((prev) => !prev);
                      audioSynth.playNucleotideClick('A');
                      hapticFeedback('light');
                    }}
                    aria-pressed={showCallouts}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all ${
                      showCallouts
                        ? isDark
                          ? 'bg-cyan-950/70 border-cyan-400/60 text-cyan-300'
                          : 'bg-cyan-100 border-cyan-500 text-cyan-900'
                        : isDark
                        ? 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Tag size={12} />
                      <span className="truncate">{t.hud.allLabels}</span>
                    </span>
                    <span className="font-mono text-[9px]">{showCallouts ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    onClick={() => {
                      if (rendererRef.current) {
                        const isNano = zoomScaleRef.current >= 300 || activeModeRef.current === 'dna_lab';
                        rendererRef.current.resetCamera(isNano);
                      }
                      audioSynth.playOpticalClick(0);
                      hapticFeedback('light');
                    }}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all ${
                      isDark
                        ? 'bg-slate-900/70 border-slate-800 text-slate-200 hover:border-cyan-400/60'
                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-cyan-500'
                    }`}
                  >
                    <RotateCcw size={12} className="text-cyan-400" />
                    <span className="truncate">{t.hud.resetView}</span>
                  </button>
                </div>

                {/* 3D Cross-Section Slicer */}
                <div className="pt-2 border-t border-slate-500/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400">
                      {t.view.slicer}
                    </span>
                    <button
                      onClick={() => {
                        onToggleSlice();
                        audioSynth.playOpticalClick(2);
                        hapticFeedback('light');
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-mono font-bold transition-all ${
                        sliceEnabled
                          ? 'bg-gradient-to-r from-cyan-600 to-teal-600 border-cyan-400 text-white'
                          : isDark
                          ? 'bg-slate-900 border-slate-700 text-slate-300'
                          : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}
                    >
                      <Scissors size={11} />
                      <span>{t.view.sliceCell}</span>
                    </button>
                  </div>

                  {sliceEnabled && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>{zoomScale.toFixed(0)}×</span>
                        <span>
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
                          <span>{t.view.reset}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setIsViewMenuOpen((prev) => !prev);
                audioSynth.playOpticalClick(0);
                hapticFeedback('light');
              }}
              aria-expanded={isViewMenuOpen}
              aria-label={t.view.viewButton}
              title={t.view.viewButton}
              className={`flex items-center gap-1.5 px-3 h-10 rounded-2xl border text-xs font-mono font-bold backdrop-blur-md shadow-xl transition-all active:scale-95 ${
                isViewMenuOpen || sliceEnabled || showCallouts || opticalFilter !== 'brightfield'
                  ? isDark
                    ? 'bg-cyan-950/90 border-cyan-400/70 text-cyan-200 eco-surface-dark'
                    : 'bg-cyan-50 border-cyan-500 text-cyan-900 eco-surface-light'
                  : isDark
                  ? 'bg-slate-950/88 border-cyan-500/30 text-slate-200 hover:border-cyan-400/60 eco-surface-dark'
                  : 'bg-white/95 border-slate-300 text-slate-800 hover:border-cyan-500 eco-surface-light'
              }`}
            >
              <Eye size={14} className="text-cyan-400" />
              <span>{t.view.viewButton}</span>
            </button>
          </div>

          {/* Bottom-Right: Minimal BioPilot Status Dot / Icon Button */}
          <div
            dir={dir}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            style={bottomOffsetStyle}
            className={`fixed ${bottomOffsetStyle ? '' : bottomOffsetClass} end-2.5 sm:end-3 z-25 flex flex-col items-end gap-2 transition-all duration-300`}
          >
            {isBioPilotOpen && (
              <div
                role="dialog"
                aria-label={t.hud.bioPilot}
                className={`w-[min(19.5rem,calc(100vw-20px))] p-3.5 rounded-2xl border backdrop-blur-xl shadow-2xl transition-all ${
                  dir === 'rtl' ? 'text-right' : 'text-left'
                } ${
                  isDark
                    ? 'bg-slate-950/96 border-cyan-500/40 text-slate-100 eco-surface-dark'
                    : 'bg-white/98 border-slate-300 text-slate-900 eco-surface-light'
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
                    aria-label={t.hud.close}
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

            <div className="flex items-center gap-1.5">
              {diagnosis.severity !== 'optimal' && !isBioPilotOpen && (
                <button
                  onClick={() => {
                    setIsBioPilotOpen(true);
                    audioSynth.playOpticalClick(0);
                    hapticFeedback('light');
                  }}
                  className={`max-w-[11rem] sm:max-w-[15rem] truncate px-2.5 py-1.5 rounded-xl border text-[10px] font-bold shadow-lg backdrop-blur-md transition-all active:scale-95 ${diagSeverityStyles}`}
                >
                  {metabolicState.oxygen < 45
                    ? t.feedback.lowO2Tip
                    : metabolicState.glucose < 40
                    ? t.feedback.lowGlucoseTip
                    : metabolicState.intracellularPh < 7.25
                    ? t.feedback.lowPhTip
                    : metabolicState.temperature > 42
                    ? t.feedback.heatTip
                    : immuneEngine.state.viralLoadInternal > 10 || immuneEngine.state.virionsExtracellular.length > 0
                    ? t.feedback.viralTip
                    : diagnosis.shortLabel}
                </button>
              )}
              <button
                onClick={() => {
                  setIsBioPilotOpen((prev) => !prev);
                  audioSynth.playOpticalClick(0);
                  hapticFeedback('light');
                }}
                aria-expanded={isBioPilotOpen}
                aria-label={t.hud.bioPilot}
                title={diagnosis.shortLabel}
                className={`relative flex items-center justify-center w-10 h-10 rounded-full border shadow-xl backdrop-blur-md transition-all hover:scale-105 active:scale-95 shrink-0 ${diagSeverityStyles}`}
              >
                <DiagIcon size={17} />
                {diagnosis.severity !== 'optimal' && (
                  <span
                    className={`absolute -top-0.5 -end-0.5 w-3 h-3 rounded-full border border-slate-950 animate-status-soft ${
                      diagnosis.severity === 'critical' ? 'bg-rose-400' : 'bg-amber-400'
                    }`}
                  />
                )}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
