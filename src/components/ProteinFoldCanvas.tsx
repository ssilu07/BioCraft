/**
 * ProteinFoldCanvas.tsx
 * Interactive 3D Protein Folding & Misfolding Viewport:
 * - Smooth TubeGeometry ribbon along CatmullRomCurve3 polypeptide backbone
 * - Color-coded Amino Acid side-chain nodes (Hydrophobic = Amber, Polar = Cyan, Charged = Violet/Coral)
 * - Wildtype Ghost Wireframe Overlay Toggle for side-by-side / overlaid comparison
 * - Multi-chain sticky aggregation visualization for Sickle-Cell misfolding
 * - Real-time thermal & pH denaturation unraveling
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { AminoAcidInfo, GeneticsEngine, PRESET_GENES } from '../engine/GeneticsTranslator';
import { useLanguage } from '../context/LanguageContext';

interface ProteinFoldCanvasProps {
  polypeptide: AminoAcidInfo[];
  activeGeneId: string;
  temperature: number;
  ph: number;
  isSickleCell: boolean;
  isThermostable: boolean;
  showWildtypeOverlay: boolean;
  theme: 'dark' | 'light';
}

export const ProteinFoldCanvas: React.FC<ProteinFoldCanvasProps> = ({
  polypeptide,
  activeGeneId,
  temperature,
  ph,
  isSickleCell,
  isThermostable,
  showWildtypeOverlay,
  theme
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const proteinGroupRef = useRef<THREE.Group | null>(null);
  const rotRef = useRef({ x: 0.25, y: 0.4, isDragging: false, prevX: 0, prevY: 0 });

  // Initialize Three.js sub-canvas
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth || 400;
    const h = container.clientHeight || 300;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme === 'dark' ? 0x050b18 : 0xf1f5f9);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 1000);
    camera.position.set(0, 8, 92);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    const dir1 = new THREE.DirectionalLight(0x38bdf8, 1.35);
    dir1.position.set(40, 60, 50);
    scene.add(dir1);

    const dir2 = new THREE.DirectionalLight(0xf43f5e, 0.75);
    dir2.position.set(-40, -30, 30);
    scene.add(dir2);

    const group = new THREE.Group();
    scene.add(group);
    proteinGroupRef.current = group;

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const nw = containerRef.current.clientWidth || 400;
      const nh = containerRef.current.clientHeight || 300;
      cameraRef.current.aspect = nw / nh;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    let animId: number;
    const animate = () => {
      if (proteinGroupRef.current) {
        if (!rotRef.current.isDragging) {
          rotRef.current.y += 0.006;
        }
        proteinGroupRef.current.rotation.x = rotRef.current.x;
        proteinGroupRef.current.rotation.y = rotRef.current.y;
      }
      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync theme background
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(theme === 'dark' ? 0x050b18 : 0xf1f5f9);
    }
  }, [theme]);

  // Rebuild 3D protein mesh when sequence, temp, pH, or overlay changes
  useEffect(() => {
    const group = proteinGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }

    const folding = GeneticsEngine.computeProteinFolding(
      polypeptide,
      temperature,
      ph,
      isSickleCell,
      isThermostable
    );

    const pts = folding.backbonePoints.map((p) => new THREE.Vector3(p.x, p.y, p.z));
    if (pts.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, Math.max(24, pts.length * 6), 1.45, 10, false);
      const ribbonColor =
        folding.status === 'Denatured'
          ? 0xf43f5e
          : folding.status === 'Misfolded / Aggregating'
          ? 0xf59e0b
          : 0x22d3ee;

      const tubeMat = new THREE.MeshStandardMaterial({
        color: ribbonColor,
        emissive: ribbonColor,
        emissiveIntensity: theme === 'dark' ? 0.35 : 0.15,
        roughness: 0.25,
        metalness: 0.15
      });
      group.add(new THREE.Mesh(tubeGeo, tubeMat));
    }

    // Amino acid residue nodes
    for (const node of folding.backbonePoints) {
      const nodeColor =
        node.colorGroup === 'hydrophobic'
          ? 0xf59e0b // Amber
          : node.colorGroup === 'polar'
          ? 0x06b6d4 // Cyan
          : node.aa.polarity === 'negative'
          ? 0xf43f5e // Coral
          : 0x818cf8; // Violet

      const sphereGeo = new THREE.SphereGeometry(node.structure === 'helix' ? 2.6 : 2.2, 14, 14);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: nodeColor,
        emissive: nodeColor,
        emissiveIntensity: theme === 'dark' ? 0.45 : 0.15,
        roughness: 0.3
      });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      sphere.position.set(node.x, node.y, node.z);
      group.add(sphere);
    }

    // Sickle-Cell sticky multi-chain aggregation polymers
    for (const aggChain of folding.aggregationChains) {
      if (aggChain.length >= 2) {
        const aggPts = aggChain.map((p) => new THREE.Vector3(p.x, p.y, p.z));
        const aggCurve = new THREE.CatmullRomCurve3(aggPts);
        const aggGeo = new THREE.TubeGeometry(aggCurve, 28, 1.15, 8, false);
        const aggMat = new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0x9a3412,
          emissiveIntensity: 0.5,
          transparent: true,
          opacity: 0.72
        });
        group.add(new THREE.Mesh(aggGeo, aggMat));
      }
    }

    // Wildtype Ghost Wireframe Overlay
    if (showWildtypeOverlay) {
      const preset = PRESET_GENES.find((g) => g.id === activeGeneId) || PRESET_GENES[0];
      const wtMRna = GeneticsEngine.transcribeDnaToMRna(preset.wildTypeDnaTemplate);
      const wtTranslation = GeneticsEngine.translateMRna(wtMRna);
      const wtFolding = GeneticsEngine.computeProteinFolding(
        wtTranslation.polypeptide,
        37,
        7.35,
        false,
        wtTranslation.mutationEffects.isThermostable
      );
      const wtPts = wtFolding.backbonePoints.map((p) => new THREE.Vector3(p.x, p.y, p.z));
      if (wtPts.length >= 2) {
        const wtCurve = new THREE.CatmullRomCurve3(wtPts);
        const wtGeo = new THREE.TubeGeometry(wtCurve, 32, 1.35, 8, false);
        const wtMat = new THREE.MeshBasicMaterial({
          color: theme === 'dark' ? 0x10b981 : 0x059669,
          wireframe: true,
          transparent: true,
          opacity: 0.45
        });
        group.add(new THREE.Mesh(wtGeo, wtMat));
      }
    }
  }, [polypeptide, activeGeneId, temperature, ph, isSickleCell, isThermostable, showWildtypeOverlay, theme]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={t.proteinFold.canvasLabel}
      onPointerDown={(e) => {
        rotRef.current.isDragging = true;
        rotRef.current.prevX = e.clientX;
        rotRef.current.prevY = e.clientY;
      }}
      onPointerMove={(e) => {
        if (!rotRef.current.isDragging) return;
        const dx = e.clientX - rotRef.current.prevX;
        const dy = e.clientY - rotRef.current.prevY;
        rotRef.current.y += dx * 0.012;
        rotRef.current.x = Math.max(-1.2, Math.min(1.2, rotRef.current.x + dy * 0.012));
        rotRef.current.prevX = e.clientX;
        rotRef.current.prevY = e.clientY;
      }}
      onPointerUp={() => {
        rotRef.current.isDragging = false;
      }}
      onPointerLeave={() => {
        rotRef.current.isDragging = false;
      }}
      className="w-full h-full cursor-grab active:cursor-grabbing rounded-xl overflow-hidden"
    />
  );
};
