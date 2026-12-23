/**
 * Bio3DRenderer.ts
 * High-Performance Three.js 3D Biological Simulation Renderer:
 * - Crystal-Clear Translucent Lipid Bilayer Membrane (Zero visual obstruction)
 * - Properly Spaced Organelles with breathing room (Nucleus, Mitochondria, Golgi, ER, Lysosomes)
 * - 3D-to-2D World Projection Tracking for Leader Lines & Callouts
 * - Seamless Scale Isolation:
 *   * Macro 10x: Extracellular fluid, red blood cells, virus swarms, macrophages
 *   * Cellular 100x: Organelles spaced cleanly without clipping or central bunching
 *   * Nanoscale 1000x: Dedicated molecular studio with centered DNA double helix & 3D Ribosome
 * - Dual-Theme Lighting & Background (Dark Cyber-Navy vs Light Clinical Bio-Lab)
 */

import * as THREE from 'three';
import { CellPhysicsEngine } from './CellPhysicsEngine';
import { MetabolicState } from './MetabolicSimulator';
import { ImmuneSystemEngine } from './ImmuneSystemEngine';

export type OpticalFilterMode = 'brightfield' | 'fluorescence' | 'phase_contrast' | 'sem';
export type SliceAxis = 'x' | 'y' | 'z';
export type GraphicsQualityMode = 'high' | 'eco';

export interface OrganelleScreenPos {
  id: string;
  name: string;
  detail: string;
  screenX: number;
  screenY: number;
  color: string;
  visible: boolean;
}

interface MaterialSnapshot {
  color: number;
  emissive: number;
  emissiveIntensity: number;
  roughness: number;
  metalness: number;
  opacity: number;
  transmission?: number;
}

export class Bio3DRenderer {
  private container: HTMLElement;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  private clock: THREE.Clock;

  // Scene Scale Groups
  private macroGroup: THREE.Group;
  private cellularGroup: THREE.Group;
  private nanoscaleGroup: THREE.Group;
  private tissueGroup: THREE.Group;

  // Tissue Swarm 3D Elements
  private tissueCellMeshes: Map<string, THREE.Mesh> = new Map();
  private tissueDefenderMeshes: Map<string, THREE.Group> = new Map();
  private tissueVirionMeshes: Map<string, THREE.Mesh> = new Map();
  private cytokineRingMeshes: Map<string, THREE.Mesh> = new Map();
  private tissueLinksLine: THREE.LineSegments | null = null;
  private cleavageFlashTimer: number = 0;

  // Cellular 3D Elements
  private membraneMesh: THREE.Mesh | null = null;
  private membraneGeometry: THREE.SphereGeometry | null = null;
  private originalMembranePositions: Float32Array | null = null;
  private membraneMaterial: THREE.MeshPhysicalMaterial | null = null;

  // Organelles
  public nucleusMesh: THREE.Group | null = null;
  public daughterNucleusMesh: THREE.Group | null = null;
  private cleavageFurrowRing: THREE.Mesh | null = null;
  private caspasePoints: THREE.Points | null = null;
  public mitochondria1: THREE.Group | null = null;
  public mitochondria2: THREE.Group | null = null;
  public atpSynthaseRotor1: THREE.Group | null = null;
  public atpSynthaseRotor2: THREE.Group | null = null;
  public golgiGroup: THREE.Group | null = null;
  public erGroup: THREE.Group | null = null;
  public lysosomes: THREE.Mesh[] = [];
  public vesicles: THREE.Mesh[] = [];
  public flagellumMesh: THREE.Line | null = null;
  private cytosolParticles: THREE.Points | null = null;

  // Pathogens & Immune Meshes
  private virionMeshes: Map<string, THREE.Group> = new Map();
  private antibodyMeshes: Map<string, THREE.Group> = new Map();
  private macrophageMeshes: Map<string, THREE.Group> = new Map();
  private redBloodCells: THREE.Mesh[] = [];

  // Nanoscale 3D Elements
  public dnaHelixGroup: THREE.Group | null = null;
  public ribosomeGroup: THREE.Group | null = null;
  public peptideChainGroup: THREE.Group | null = null;
  private mrnaFilamentMesh: THREE.Line | null = null;
  private dnaRungMeshes: Array<[THREE.Mesh, THREE.Mesh]> = [];
  private activeFlashRungIndex: number = -1;
  private mitoCoreMat: THREE.MeshStandardMaterial | null = null;
  private lastWasNanoscale: boolean = false;

  // Lights & Atmosphere
  private ambientLight: THREE.AmbientLight | null = null;
  private dirLight1: THREE.DirectionalLight | null = null;
  private dirLight2: THREE.DirectionalLight | null = null;
  private gfpLight: THREE.PointLight | null = null;
  private atpLight1: THREE.PointLight | null = null;
  public currentTheme: 'dark' | 'light' = 'dark';
  public opticalFilter: OpticalFilterMode = 'brightfield';
  public qualityMode: GraphicsQualityMode = 'high';
  private materialSnapshots: Map<THREE.Material, MaterialSnapshot> = new Map();
  private cleanupListeners: (() => void) | null = null;
  private isContextLost: boolean = false;
  private contextLostHandler: ((event: Event) => void) | null = null;
  private contextRestoredHandler: (() => void) | null = null;
  private onContextLostCallback: ((lost: boolean) => void) | null = null;

  // 3D Cross-Section Slicer
  private sliceEnabled: boolean = false;
  private sliceAxis: SliceAxis = 'z';
  private sliceOffset: number = 1.0; // -1.0 to +1.0 (1.0 = unclipped)
  private clipPlane: THREE.Plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 5000);
  private sliceRingMesh: THREE.Mesh | null = null;
  private sliceRingMaterial: THREE.MeshBasicMaterial | null = null;

  // Camera & Interaction (Exponential Damped Fly-Through)
  private targetZoom: number = 100; // 10, 100, 1000
  public currentZoom: number = 100;
  private cameraDistance: number = 520;
  private targetCamDistance: number = 520;
  private currentFov: number = 45;
  private targetFov: number = 45;
  private currentLookAt: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  private targetLookAt: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  private isPointerDown: boolean = false;
  private pointerPrevX: number = 0;
  private pointerPrevY: number = 0;
  private targetRotX: number = 0.22;
  private targetRotY: number = 0.35;
  private rotX: number = 0.22;
  private rotY: number = 0.35;
  private autoOrbit: boolean = false;

  // Projected Callout Cache
  public projectedCallouts: OrganelleScreenPos[] = [];
  private tempProjVec: THREE.Vector3 = new THREE.Vector3();
  private membraneDeformAccum: number = 0;
  private membraneWasDeformed: boolean = false;
  private showCalloutsProjection: boolean = true;

  constructor(container: HTMLElement, qualityMode: GraphicsQualityMode = 'high') {
    this.container = container;
    this.qualityMode = qualityMode;
    this.scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(45, width / height, 1, 6000);
    this.camera.position.set(0, 60, 520);

    this.renderer = new THREE.WebGLRenderer({
      antialias: qualityMode === 'high',
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.localClippingEnabled = true;
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, qualityMode === 'eco' ? 1.0 : 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);
    this.clock = new THREE.Clock();

    // Scale Groups
    this.macroGroup = new THREE.Group();
    this.cellularGroup = new THREE.Group();
    this.nanoscaleGroup = new THREE.Group();
    this.tissueGroup = new THREE.Group();
    this.tissueGroup.visible = false;

    this.scene.add(this.macroGroup);
    this.scene.add(this.cellularGroup);
    this.scene.add(this.nanoscaleGroup);
    this.scene.add(this.tissueGroup);

    this.initLights();
    this.buildCellular3D();
    this.buildMacro3D();
    this.buildNanoscale3D();
    this.setupInteractionListeners();
    this.setupWebGLContextHandlers();
    this.setTheme('dark');
  }

  public setContextLossHandler(callback: ((lost: boolean) => void) | null): void {
    this.onContextLostCallback = callback;
  }

  private setupWebGLContextHandlers(): void {
    const canvas = this.renderer.domElement;
    this.contextLostHandler = (event: Event) => {
      event.preventDefault();
      this.isContextLost = true;
      this.onContextLostCallback?.(true);
    };
    this.contextRestoredHandler = () => {
      this.isContextLost = false;
      this.renderer.localClippingEnabled = true;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.25;
      this.setQualityMode(this.qualityMode);
      this.setTheme(this.currentTheme);
      this.setOpticalFilter(this.opticalFilter);
      this.setSliceState(this.sliceEnabled, this.sliceAxis, this.sliceOffset);
      this.onContextLostCallback?.(false);
    };
    canvas.addEventListener('webglcontextlost', this.contextLostHandler, false);
    canvas.addEventListener('webglcontextrestored', this.contextRestoredHandler, false);
  }

  public setQualityMode(mode: GraphicsQualityMode): void {
    this.qualityMode = mode;
    const nextPixelRatio = Math.min(window.devicePixelRatio, mode === 'eco' ? 1.0 : 2);
    if (Math.abs(this.renderer.getPixelRatio() - nextPixelRatio) > 0.01) {
      this.renderer.setPixelRatio(nextPixelRatio);
    }
    this.setTheme(this.currentTheme);
  }

  public setAutoOrbit(enabled: boolean): void {
    this.autoOrbit = enabled;
  }

  public setCalloutsEnabled(enabled: boolean): void {
    this.showCalloutsProjection = enabled;
    if (!enabled) {
      this.projectedCallouts = [];
    }
  }

  private applyQualityToMembrane(): void {
    const isEco = this.qualityMode === 'eco';

    // Disable Three.js transmission pass on ALL MeshPhysicalMaterials in Eco mode.
    // Even ONE visible mesh with transmission > 0 forces a full-scene extra render
    // pass + mipmap generation every frame (~200-300MB GPU memory & severe jank on Android WebView).
    this.scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!(mat instanceof THREE.MeshPhysicalMaterial)) continue;
        if (mat === this.membraneMaterial) continue;
        this.captureMaterialSnapshot(mat);
        const snap = this.materialSnapshots.get(mat);
        const desiredTransmission = isEco ? 0 : (snap?.transmission ?? mat.transmission);
        const needsRecompile = (mat.transmission > 0) !== (desiredTransmission > 0);
        mat.transmission = desiredTransmission;
        if (isEco) {
          mat.transparent = true;
          mat.opacity = Math.min(mat.opacity, snap?.opacity ?? 0.92);
        } else if (snap) {
          mat.opacity = snap.opacity;
        }
        if (needsRecompile) {
          mat.needsUpdate = true;
        }
      }
    });

    if (!this.membraneMaterial) return;
    const targetTransmission = isEco ? 0 : this.membraneMaterial.transmission;
    const targetTransparent = true;
    const targetOpacity = isEco ? Math.min(this.membraneMaterial.opacity, 0.3) : this.membraneMaterial.opacity;
    const needsShaderRecompile =
      (this.membraneMaterial.transmission > 0) !== (targetTransmission > 0) ||
      this.membraneMaterial.transparent !== targetTransparent;
    this.membraneMaterial.transmission = targetTransmission;
    this.membraneMaterial.transparent = targetTransparent;
    this.membraneMaterial.opacity = targetOpacity;
    if (needsShaderRecompile) {
      this.membraneMaterial.needsUpdate = true;
    }
  }

  public setTheme(theme: 'dark' | 'light'): void {
    this.currentTheme = theme;
    this.applyBrightfieldTheme(theme);
    if (this.opticalFilter !== 'brightfield') {
      this.applyOpticalFilter(this.opticalFilter);
    }
    this.applyQualityToMembrane();
  }

  private applyBrightfieldTheme(theme: 'dark' | 'light'): void {
    if (theme === 'dark') {
      this.scene.background = new THREE.Color(0x030712);
      this.scene.fog = new THREE.FogExp2(0x030712, 0.0005);
      if (this.ambientLight) {
        this.ambientLight.color.setHex(0x0f1d36);
        this.ambientLight.intensity = 1.9;
      }
      if (this.dirLight1) {
        this.dirLight1.color.setHex(0x38bdf8);
        this.dirLight1.intensity = 2.4;
      }
      if (this.dirLight2) {
        this.dirLight2.color.setHex(0x818cf8);
        this.dirLight2.intensity = 1.4;
      }
      if (this.membraneMaterial) {
        this.membraneMaterial.color.setHex(0x06b6d4);
        this.membraneMaterial.emissive.setHex(0x042f2e);
        this.membraneMaterial.emissiveIntensity = 0.25;
        this.membraneMaterial.opacity = 0.35; // Translucent crystal shell!
        this.membraneMaterial.transmission = this.qualityMode === 'eco' ? 0 : 0.92;
        this.membraneMaterial.roughness = 0.12;
        this.membraneMaterial.metalness = 0.05;
      }
    } else {
      // Light Mode: Clinical Bio-Lab White/Slate
      this.scene.background = new THREE.Color(0xf8fafc);
      this.scene.fog = new THREE.FogExp2(0xf1f5f9, 0.0003);
      if (this.ambientLight) {
        this.ambientLight.color.setHex(0xffffff);
        this.ambientLight.intensity = 2.5;
      }
      if (this.dirLight1) {
        this.dirLight1.color.setHex(0x0284c7);
        this.dirLight1.intensity = 1.8;
      }
      if (this.dirLight2) {
        this.dirLight2.color.setHex(0x818cf8);
        this.dirLight2.intensity = 1.4;
      }
      if (this.membraneMaterial) {
        this.membraneMaterial.color.setHex(0x0284c7);
        this.membraneMaterial.emissive.setHex(0x0369a1);
        this.membraneMaterial.emissiveIntensity = 0.15;
        this.membraneMaterial.opacity = 0.32;
        this.membraneMaterial.transmission = this.qualityMode === 'eco' ? 0 : 0.94;
        this.membraneMaterial.roughness = 0.15;
        this.membraneMaterial.metalness = 0.05;
      }
    }
  }

  public setOpticalFilter(filter: OpticalFilterMode): void {
    this.opticalFilter = filter;
    this.applyOpticalFilter(filter);
    this.applyQualityToMembrane();
  }

  public setSliceState(enabled: boolean, axis: SliceAxis, offset: number): void {
    this.sliceEnabled = enabled;
    this.sliceAxis = axis;
    this.sliceOffset = Math.max(-1, Math.min(1, offset));
  }

  private captureMaterialSnapshot(mat: THREE.Material): void {
    if (this.materialSnapshots.has(mat)) return;
    if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
      this.materialSnapshots.set(mat, {
        color: mat.color.getHex(),
        emissive: mat.emissive.getHex(),
        emissiveIntensity: mat.emissiveIntensity,
        roughness: mat.roughness,
        metalness: mat.metalness,
        opacity: mat.opacity,
        transmission: mat instanceof THREE.MeshPhysicalMaterial ? mat.transmission : undefined
      });
    }
  }

  private restoreGroupMaterials(root: THREE.Object3D): void {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material && obj !== this.membraneMesh && obj !== this.sliceRingMesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          const snap = this.materialSnapshots.get(mat);
          if (snap && (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial)) {
            mat.color.setHex(snap.color);
            mat.emissive.setHex(snap.emissive);
            mat.emissiveIntensity = snap.emissiveIntensity;
            mat.roughness = snap.roughness;
            mat.metalness = snap.metalness;
            mat.opacity = snap.opacity;
            if (mat instanceof THREE.MeshPhysicalMaterial && snap.transmission !== undefined) {
              mat.transmission = snap.transmission;
            }
          }
        }
      }
    });
  }

  private applyMaterialStyle(
    root: THREE.Object3D,
    opts: {
      color: number;
      emissive: number;
      emissiveIntensity: number;
      roughness?: number;
      metalness?: number;
      opacity?: number;
      transmission?: number;
    }
  ): void {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material && obj !== this.membraneMesh && obj !== this.sliceRingMesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          this.captureMaterialSnapshot(mat);
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            mat.color.setHex(opts.color);
            mat.emissive.setHex(opts.emissive);
            mat.emissiveIntensity = opts.emissiveIntensity;
            if (opts.roughness !== undefined) mat.roughness = opts.roughness;
            if (opts.metalness !== undefined) mat.metalness = opts.metalness;
            if (opts.opacity !== undefined) mat.opacity = opts.opacity;
            if (mat instanceof THREE.MeshPhysicalMaterial && opts.transmission !== undefined) {
              mat.transmission = opts.transmission;
            }
          }
        }
      }
    });
  }

  private applyOpticalFilter(filter: OpticalFilterMode): void {
    // Always restore original organelle materials first so switching modes is clean
    this.restoreGroupMaterials(this.cellularGroup);
    this.restoreGroupMaterials(this.macroGroup);
    this.restoreGroupMaterials(this.nanoscaleGroup);

    if (filter === 'brightfield') {
      this.applyBrightfieldTheme(this.currentTheme);
      return;
    }

    if (filter === 'fluorescence') {
      this.scene.background = new THREE.Color(0x02040a);
      this.scene.fog = new THREE.FogExp2(0x02040a, 0.00055);
      if (this.ambientLight) {
        this.ambientLight.color.setHex(0x0b1120);
        this.ambientLight.intensity = 0.42;
      }
      if (this.dirLight1) {
        this.dirLight1.color.setHex(0x38bdf8);
        this.dirLight1.intensity = 0.65;
      }
      if (this.dirLight2) {
        this.dirLight2.color.setHex(0x7c3aed);
        this.dirLight2.intensity = 0.55;
      }
      if (this.membraneMaterial) {
        this.membraneMaterial.color.setHex(0x0f172a);
        this.membraneMaterial.emissive.setHex(0x064e3b);
        this.membraneMaterial.emissiveIntensity = 0.18;
        this.membraneMaterial.opacity = 0.14;
        this.membraneMaterial.transmission = 0.95;
        this.membraneMaterial.roughness = 0.12;
        this.membraneMaterial.metalness = 0.05;
      }
      if (this.nucleusMesh) {
        this.applyMaterialStyle(this.nucleusMesh, {
          color: 0x7c3aed,
          emissive: 0x7c3aed,
          emissiveIntensity: 1.25,
          roughness: 0.25
        });
      }
      if (this.mitochondria1) {
        this.applyMaterialStyle(this.mitochondria1, {
          color: 0x00ffaa,
          emissive: 0x00ffaa,
          emissiveIntensity: 1.2,
          roughness: 0.2
        });
      }
      if (this.mitochondria2) {
        this.applyMaterialStyle(this.mitochondria2, {
          color: 0x00ffaa,
          emissive: 0x00ffaa,
          emissiveIntensity: 1.2,
          roughness: 0.2
        });
      }
      if (this.golgiGroup) {
        this.applyMaterialStyle(this.golgiGroup, {
          color: 0x06b6d4,
          emissive: 0x0891b2,
          emissiveIntensity: 0.95
        });
      }
      if (this.erGroup) {
        this.applyMaterialStyle(this.erGroup, {
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.85
        });
      }
      for (const lyso of this.lysosomes) {
        this.applyMaterialStyle(lyso, {
          color: 0xfb923c,
          emissive: 0xea580c,
          emissiveIntensity: 1.05
        });
      }
      for (const vMesh of this.virionMeshes.values()) {
        this.applyMaterialStyle(vMesh, {
          color: 0xff2a6d,
          emissive: 0xff2a6d,
          emissiveIntensity: 1.45
        });
      }
      if (this.dnaHelixGroup) {
        this.applyMaterialStyle(this.dnaHelixGroup, {
          color: 0x7c3aed,
          emissive: 0x00ffaa,
          emissiveIntensity: 1.1
        });
      }
      return;
    }

    if (filter === 'phase_contrast') {
      const isDark = this.currentTheme === 'dark';
      this.scene.background = new THREE.Color(isDark ? 0x0b1120 : 0xdce4ee);
      this.scene.fog = new THREE.FogExp2(isDark ? 0x0b1120 : 0xdce4ee, 0.0004);
      if (this.ambientLight) {
        this.ambientLight.color.setHex(isDark ? 0x334155 : 0xe2e8f0);
        this.ambientLight.intensity = isDark ? 1.3 : 1.9;
      }
      if (this.dirLight1) {
        this.dirLight1.color.setHex(0xe2e8f0);
        this.dirLight1.intensity = 2.8;
      }
      if (this.dirLight2) {
        this.dirLight2.color.setHex(0x64748b);
        this.dirLight2.intensity = 2.1;
      }
      if (this.membraneMaterial) {
        this.membraneMaterial.color.setHex(0xcbd5e1);
        this.membraneMaterial.emissive.setHex(0x38bdf8);
        this.membraneMaterial.emissiveIntensity = 0.42;
        this.membraneMaterial.opacity = 0.42;
        this.membraneMaterial.transmission = 0.72;
        this.membraneMaterial.roughness = 0.08;
        this.membraneMaterial.metalness = 0.35;
      }
      this.applyMaterialStyle(this.cellularGroup, {
        color: 0xcbd5e1,
        emissive: 0x1e293b,
        emissiveIntensity: 0.38,
        roughness: 0.22,
        metalness: 0.28
      });
      this.applyMaterialStyle(this.nanoscaleGroup, {
        color: 0xcbd5e1,
        emissive: 0x334155,
        emissiveIntensity: 0.4,
        roughness: 0.22,
        metalness: 0.28
      });
      return;
    }

    if (filter === 'sem') {
      this.scene.background = new THREE.Color(0x090d16);
      this.scene.fog = new THREE.FogExp2(0x090d16, 0.00045);
      if (this.ambientLight) {
        this.ambientLight.color.setHex(0x1e293b);
        this.ambientLight.intensity = 0.95;
      }
      if (this.dirLight1) {
        this.dirLight1.color.setHex(0xffffff);
        this.dirLight1.intensity = 3.2;
      }
      if (this.dirLight2) {
        this.dirLight2.color.setHex(0x94a3b8);
        this.dirLight2.intensity = 1.85;
      }
      if (this.membraneMaterial) {
        this.membraneMaterial.color.setHex(0x94a3b8);
        this.membraneMaterial.emissive.setHex(0x0f172a);
        this.membraneMaterial.emissiveIntensity = 0.14;
        this.membraneMaterial.opacity = 0.56;
        this.membraneMaterial.transmission = 0.35;
        this.membraneMaterial.roughness = 0.68;
        this.membraneMaterial.metalness = 0.45;
      }
      this.applyMaterialStyle(this.cellularGroup, {
        color: 0xcbd5e1,
        emissive: 0x1e293b,
        emissiveIntensity: 0.08,
        roughness: 0.72,
        metalness: 0.35
      });
      this.applyMaterialStyle(this.macroGroup, {
        color: 0x94a3b8,
        emissive: 0x0f172a,
        emissiveIntensity: 0.06,
        roughness: 0.75,
        metalness: 0.35
      });
      this.applyMaterialStyle(this.nanoscaleGroup, {
        color: 0xcbd5e1,
        emissive: 0x1e293b,
        emissiveIntensity: 0.08,
        roughness: 0.72,
        metalness: 0.35
      });
    }
  }

  private initLights(): void {
    this.ambientLight = new THREE.AmbientLight(0x0f1d36, 1.9);
    this.scene.add(this.ambientLight);

    this.dirLight1 = new THREE.DirectionalLight(0x38bdf8, 2.4);
    this.dirLight1.position.set(300, 450, 300);
    this.scene.add(this.dirLight1);

    this.dirLight2 = new THREE.DirectionalLight(0x818cf8, 1.4);
    this.dirLight2.position.set(-300, -250, -200);
    this.scene.add(this.dirLight2);

    this.gfpLight = new THREE.PointLight(0x84cc16, 0, 260);
    this.gfpLight.position.set(0, 0, 0);
    this.cellularGroup.add(this.gfpLight);

    this.atpLight1 = new THREE.PointLight(0xfacc15, 1.5, 200);
    this.atpLight1.position.set(65, -20, 25);
    this.cellularGroup.add(this.atpLight1);
  }

  /**
   * Builds the 3D Eukaryotic Cell with crystal-clear membrane and well-spaced organelles
   */
  private buildCellular3D(): void {
    // 1. Crystal-Clear Translucent Cell Membrane
    this.membraneGeometry = new THREE.SphereGeometry(160, 48, 36);
    this.originalMembranePositions = new Float32Array(this.membraneGeometry.attributes.position.array);

    this.membraneMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      emissive: 0x042f2e,
      emissiveIntensity: 0.25,
      metalness: 0.05,
      roughness: 0.12,
      transmission: this.qualityMode === 'eco' ? 0 : 0.92,
      thickness: 8.0,
      transparent: true,
      opacity: this.qualityMode === 'eco' ? 0.28 : 0.35, // Clear view to the inside!
      depthWrite: false,
      side: THREE.DoubleSide,
      clippingPlanes: [this.clipPlane],
      clipShadows: true
    });

    this.membraneMesh = new THREE.Mesh(this.membraneGeometry, this.membraneMaterial);
    this.cellularGroup.add(this.membraneMesh);

    // Cross-Section Laser Microtome Ring
    const ringGeo = new THREE.TorusGeometry(1, 1.5, 12, 72);
    this.sliceRingMaterial = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.88,
      depthWrite: false
    });
    this.sliceRingMesh = new THREE.Mesh(ringGeo, this.sliceRingMaterial);
    this.sliceRingMesh.visible = false;
    this.cellularGroup.add(this.sliceRingMesh);

    // 2. Nucleus (Centered, compact radius 38)
    this.nucleusMesh = new THREE.Group();
    const nucleusGeo = new THREE.SphereGeometry(38, 32, 24);
    const nucleusMat = new THREE.MeshPhysicalMaterial({
      color: 0x6366f1,
      emissive: 0x312e81,
      emissiveIntensity: 0.7,
      roughness: 0.35,
      transmission: this.qualityMode === 'eco' ? 0 : 0.55,
      transparent: true,
      opacity: 0.9
    });
    const nucleusSphere = new THREE.Mesh(nucleusGeo, nucleusMat);
    this.nucleusMesh.add(nucleusSphere);

    // Chromatin Core inside nucleus
    const chromatinGeo = new THREE.DodecahedronGeometry(24, 2);
    const chromatinMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.9,
      wireframe: true
    });
    const chromatinMesh = new THREE.Mesh(chromatinGeo, chromatinMat);
    this.nucleusMesh.add(chromatinMesh);

    // Nuclear Pores (Gold rings)
    for (let i = 0; i < 14; i++) {
      const phi = Math.acos(-1 + (2 * i) / 14);
      const theta = Math.sqrt(14 * Math.PI) * phi;
      const poreGeo = new THREE.TorusGeometry(2.6, 0.9, 8, 16);
      const poreMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309 });
      const pore = new THREE.Mesh(poreGeo, poreMat);
      pore.position.setFromSphericalCoords(38, phi, theta);
      pore.lookAt(0, 0, 0);
      this.nucleusMesh.add(pore);
    }
    this.nucleusMesh.position.set(0, 0, 0);
    this.cellularGroup.add(this.nucleusMesh);

    // 2b. Daughter Nucleus (visible during M-phase & Cytokinesis)
    this.daughterNucleusMesh = new THREE.Group();
    const dNucSphere = new THREE.Mesh(nucleusGeo, nucleusMat);
    this.daughterNucleusMesh.add(dNucSphere);
    const dChromatin = new THREE.Mesh(chromatinGeo, chromatinMat);
    this.daughterNucleusMesh.add(dChromatin);
    this.daughterNucleusMesh.visible = false;
    this.cellularGroup.add(this.daughterNucleusMesh);

    // 2c. Contractile Cleavage Furrow Ring (glowing actomyosin ring during Cytokinesis)
    const furrowGeo = new THREE.TorusGeometry(150, 4.2, 16, 48);
    const furrowMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x84cc16,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.9
    });
    this.cleavageFurrowRing = new THREE.Mesh(furrowGeo, furrowMat);
    this.cleavageFurrowRing.rotation.y = Math.PI / 2;
    this.cleavageFurrowRing.visible = false;
    this.cellularGroup.add(this.cleavageFurrowRing);

    // 2d. Apoptotic Caspase-Cascade Particle Cloud
    const caspaseCount = 70;
    const caspaseGeo = new THREE.BufferGeometry();
    const caspasePos = new Float32Array(caspaseCount * 3);
    for (let i = 0; i < caspaseCount; i++) {
      const r = 40 + Math.random() * 110;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      caspasePos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      caspasePos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      caspasePos[i * 3 + 2] = r * Math.cos(phi);
    }
    caspaseGeo.setAttribute('position', new THREE.BufferAttribute(caspasePos, 3));
    const caspaseMat = new THREE.PointsMaterial({
      color: 0xfbbf24,
      size: 5.5,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });
    this.caspasePoints = new THREE.Points(caspaseGeo, caspaseMat);
    this.caspasePoints.visible = false;
    this.cellularGroup.add(this.caspasePoints);

    // 3. Golgi Apparatus (Placed cleanly on Left at x = -70, y = 8, z = -15)
    this.golgiGroup = new THREE.Group();
    for (let g = 0; g < 4; g++) {
      const cisternGeo = new THREE.TorusGeometry(24 - g * 3.5, 3.2, 12, 32, Math.PI * 0.85);
      const cisternMat = new THREE.MeshStandardMaterial({
        color: 0xec4899,
        emissive: 0x9d174d,
        emissiveIntensity: 0.5,
        roughness: 0.35
      });
      const cistern = new THREE.Mesh(cisternGeo, cisternMat);
      cistern.position.set(0, g * 6.5, 0);
      cistern.rotation.x = Math.PI / 2;
      this.golgiGroup.add(cistern);
    }
    this.golgiGroup.position.set(-70, 8, -15);
    this.golgiGroup.rotation.y = Math.PI / 5;
    this.cellularGroup.add(this.golgiGroup);

    // 4. Primary Mitochondrion (Placed on Right at x = 65, y = -22, z = 15)
    this.mitochondria1 = new THREE.Group();
    const mitoGeo1 = new THREE.CapsuleGeometry(18, 44, 16, 24);
    const mitoMat1 = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0x92400e,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      transmission: this.qualityMode === 'eco' ? 0 : 0.65,
      transparent: true,
      opacity: 0.92
    });
    const mitoBody1 = new THREE.Mesh(mitoGeo1, mitoMat1);
    mitoBody1.rotation.z = Math.PI / 3.5;
    this.mitochondria1.add(mitoBody1);

    // Subtle inner cristae/energy core highlight synced to live ATP
    const coreGeo = new THREE.CapsuleGeometry(10, 32, 8, 12);
    this.mitoCoreMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.72,
      roughness: 0.25
    });
    const mitoCore1 = new THREE.Mesh(coreGeo, this.mitoCoreMat);
    mitoCore1.rotation.z = Math.PI / 3.5;
    this.mitochondria1.add(mitoCore1);

    // Spinning ATP Synthase Rotor
    this.atpSynthaseRotor1 = new THREE.Group();
    const rotorHeadGeo = new THREE.CylinderGeometry(4.5, 4.5, 6, 8);
    const rotorHeadMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, metalness: 0.8, roughness: 0.2 });
    const rotorHead = new THREE.Mesh(rotorHeadGeo, rotorHeadMat);
    this.atpSynthaseRotor1.add(rotorHead);

    for (let b = 0; b < 6; b++) {
      const bladeGeo = new THREE.BoxGeometry(1.6, 4.5, 6.5);
      const bladeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.rotation.y = (b * Math.PI) / 3;
      this.atpSynthaseRotor1.add(blade);
    }
    this.atpSynthaseRotor1.position.set(16, 12, 10);
    this.mitochondria1.add(this.atpSynthaseRotor1);
    this.mitochondria1.position.set(65, -22, 15);
    this.cellularGroup.add(this.mitochondria1);

    // 5. Secondary Mitochondrion (Balanced at x = -25, y = -60, z = 20)
    this.mitochondria2 = new THREE.Group();
    const mitoBody2 = new THREE.Mesh(mitoGeo1, mitoMat1);
    mitoBody2.rotation.z = -Math.PI / 4;
    mitoBody2.scale.set(0.75, 0.75, 0.75);
    this.mitochondria2.add(mitoBody2);
    this.mitochondria2.position.set(-25, -60, 20);
    this.cellularGroup.add(this.mitochondria2);

    // 6. Rough Endoplasmic Reticulum (Arching gently above nucleus with crisp cyan/violet contrast)
    this.erGroup = new THREE.Group();
    for (let r = 0; r < 3; r++) {
      const sheetGeo = new THREE.TorusGeometry(32 + r * 7, 2.7, 8, 24, Math.PI * 0.7);
      const sheetMat = new THREE.MeshStandardMaterial({
        color: r % 2 === 0 ? 0x6366f1 : 0x22d3ee,
        emissive: r % 2 === 0 ? 0x4338ca : 0x0e7490,
        emissiveIntensity: 0.55,
        roughness: 0.35
      });
      const sheet = new THREE.Mesh(sheetGeo, sheetMat);
      sheet.rotation.y = Math.PI / 4 + r * 0.15;
      sheet.position.set(0, -6 + r * 5, 0);
      this.erGroup.add(sheet);

      // Ribosomes
      for (let s = 0; s < 6; s++) {
        const riboGeo = new THREE.SphereGeometry(1.5, 8, 8);
        const riboMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239 });
        const ribo = new THREE.Mesh(riboGeo, riboMat);
        ribo.position.set(
          Math.cos(s * 0.48) * (32 + r * 7),
          -6 + r * 5 + (Math.random() - 0.5) * 2,
          Math.sin(s * 0.48) * (32 + r * 7)
        );
        this.erGroup.add(ribo);
      }
    }
    this.erGroup.position.set(-10, 48, 8);
    this.cellularGroup.add(this.erGroup);

    // 7. Translucent Lysosomes (Distributed at upper right and lower left)
    this.lysosomes = [];
    const lysoPositions = [
      new THREE.Vector3(60, 45, -20),
      new THREE.Vector3(-55, -40, -25),
      new THREE.Vector3(75, 10, -35)
    ];

    for (let l = 0; l < lysoPositions.length; l++) {
      const lysoGeo = new THREE.SphereGeometry(11, 16, 16);
      const lysoMat = new THREE.MeshPhysicalMaterial({
        color: 0xef4444,
        emissive: 0x991b1b,
        emissiveIntensity: 0.75,
        roughness: 0.2,
        transmission: this.qualityMode === 'eco' ? 0 : 0.65,
        transparent: true
      });
      const lyso = new THREE.Mesh(lysoGeo, lysoMat);
      lyso.position.copy(lysoPositions[l]);
      this.cellularGroup.add(lyso);
      this.lysosomes.push(lyso);
    }

    // 8. Transport Vesicles (Drifting between Golgi and Membrane)
    this.vesicles = [];
    for (let v = 0; v < 6; v++) {
      const vesGeo = new THREE.SphereGeometry(4.5, 12, 12);
      const vesMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 });
      const ves = new THREE.Mesh(vesGeo, vesMat);
      ves.position.set(-75 - v * 8, 12 + (v % 2) * 8, -12 + v * 5);
      this.cellularGroup.add(ves);
      this.vesicles.push(ves);
    }

    // 9. Whipping Flagellum
    const curvePoints: THREE.Vector3[] = [];
    for (let p = 0; p < 35; p++) {
      curvePoints.push(new THREE.Vector3(-160 - p * 7, Math.sin(p * 0.5) * 7, Math.cos(p * 0.5) * 7));
    }
    const flagGeo = new THREE.BufferGeometry().setFromPoints(curvePoints);
    const flagMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 3 });
    this.flagellumMesh = new THREE.Line(flagGeo, flagMat);
    this.flagellumMesh.visible = false;
    this.cellularGroup.add(this.flagellumMesh);

    // 10. Cytosolic Streaming Particles
    const particleCount = 100;
    const particleGeo = new THREE.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const r = Math.random() * 125 + 40;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      particlePos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      particlePos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      particlePos[i * 3 + 2] = r * Math.cos(phi);

      particleColors[i * 3] = 0.05 + Math.random() * 0.5;
      particleColors[i * 3 + 1] = 0.65 + Math.random() * 0.35;
      particleColors[i * 3 + 2] = 0.85 + Math.random() * 0.15;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 3.5,
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending
    });
    this.cytosolParticles = new THREE.Points(particleGeo, particleMat);
    this.cellularGroup.add(this.cytosolParticles);
  }

  /**
   * Builds Macro Scale (10x) elements
   */
  private buildMacro3D(): void {
    this.redBloodCells = [];
    for (let i = 0; i < 28; i++) {
      const rbcGeo = new THREE.CylinderGeometry(16, 16, 4.5, 24);
      const rbcMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.1 });
      const rbc = new THREE.Mesh(rbcGeo, rbcMat);
      rbc.scale.set(1.0, 0.45, 1.0);
      rbc.position.set((Math.random() - 0.5) * 1500, (Math.random() - 0.5) * 1100, (Math.random() - 0.5) * 450);
      rbc.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.macroGroup.add(rbc);
      this.redBloodCells.push(rbc);
    }
  }

  /**
   * Builds Nanoscale (1000x) elements: Centered Clean Molecular Studio
   */
  private buildNanoscale3D(): void {
    this.nanoscaleGroup.position.set(0, 0, 0);
    this.nanoscaleGroup.visible = false;

    // 1. 3D DNA Double Helix Strand (Centered cleanly at x = -28)
    this.dnaHelixGroup = new THREE.Group();
    const baseColors: Record<string, number> = {
      A: 0x38bdf8,
      T: 0xf43f5e,
      C: 0xfacc15,
      G: 0x84cc16
    };

    const helixPairs = [
      ['A', 'T'], ['C', 'G'], ['T', 'A'], ['G', 'C'],
      ['A', 'T'], ['A', 'T'], ['C', 'G'], ['G', 'C'],
      ['T', 'A'], ['C', 'G'], ['A', 'T'], ['G', 'C']
    ];

    this.dnaRungMeshes = [];
    for (let i = 0; i < helixPairs.length; i++) {
      const y = (i - helixPairs.length / 2) * 14;
      const angle = i * 0.55;
      const radius = 22;

      const p1X = Math.cos(angle) * radius;
      const p1Z = Math.sin(angle) * radius;
      const p2X = -p1X;
      const p2Z = -p1Z;

      const s1Geo = new THREE.SphereGeometry(2.8, 12, 12);
      const s1Mat = new THREE.MeshStandardMaterial({ color: 0x94a3b8 });
      const s1 = new THREE.Mesh(s1Geo, s1Mat);
      s1.position.set(p1X, y, p1Z);
      this.dnaHelixGroup.add(s1);

      const s2 = new THREE.Mesh(s1Geo, s1Mat);
      s2.position.set(p2X, y, p2Z);
      this.dnaHelixGroup.add(s2);

      const base1Type = helixPairs[i][0];
      const base2Type = helixPairs[i][1];

      const rung1Geo = new THREE.CylinderGeometry(1.4, 1.4, radius, 8);
      const rung1Mat = new THREE.MeshStandardMaterial({ color: baseColors[base1Type], emissive: baseColors[base1Type], emissiveIntensity: 0.42 });
      const rung1 = new THREE.Mesh(rung1Geo, rung1Mat);
      rung1.position.set(p1X * 0.5, y, p1Z * 0.5);
      rung1.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p1X, 0, p1Z).normalize());
      this.dnaHelixGroup.add(rung1);

      const rung2Geo = new THREE.CylinderGeometry(1.4, 1.4, radius, 8);
      const rung2Mat = new THREE.MeshStandardMaterial({ color: baseColors[base2Type], emissive: baseColors[base2Type], emissiveIntensity: 0.42 });
      const rung2 = new THREE.Mesh(rung2Geo, rung2Mat);
      rung2.position.set(p2X * 0.5, y, p2Z * 0.5);
      rung2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(p2X, 0, p2Z).normalize());
      this.dnaHelixGroup.add(rung2);
      this.dnaRungMeshes.push([rung1, rung2]);
    }

    this.dnaHelixGroup.position.set(-28, 0, 0);
    this.nanoscaleGroup.add(this.dnaHelixGroup);

    // 2. 3D Ribosome Translation Machine (Scaled and positioned neatly beside DNA)
    this.ribosomeGroup = new THREE.Group();
    const largeGeo = new THREE.DodecahedronGeometry(24, 2);
    const largeMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.4, emissive: 0x831843 });
    const largeSubunit = new THREE.Mesh(largeGeo, largeMat);
    largeSubunit.position.set(0, 13, 0);
    this.ribosomeGroup.add(largeSubunit);

    const smallGeo = new THREE.SphereGeometry(16, 20, 20);
    const smallMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.4, emissive: 0x581c87 });
    const smallSubunit = new THREE.Mesh(smallGeo, smallMat);
    smallSubunit.position.set(0, -12, 0);
    this.ribosomeGroup.add(smallSubunit);

    // Peptide chain
    this.peptideChainGroup = new THREE.Group();
    for (let c = 0; c < 7; c++) {
      const beadGeo = new THREE.SphereGeometry(2.6, 12, 12);
      const beadMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 });
      const bead = new THREE.Mesh(beadGeo, beadMat);
      bead.position.set(c * 5, 26 + Math.sin(c) * 2.2, (c % 2) * 2.5);
      this.peptideChainGroup.add(bead);
    }
    this.ribosomeGroup.add(this.peptideChainGroup);

    this.ribosomeGroup.scale.set(0.65, 0.65, 0.65);
    this.ribosomeGroup.position.set(26, -3, 0);
    this.nanoscaleGroup.add(this.ribosomeGroup);

    // 3. Glowing mRNA Filament connecting DNA transcription fork to Ribosome
    const filamentPoints = [
      new THREE.Vector3(-10, 0, 0),
      new THREE.Vector3(2, 6, 4),
      new THREE.Vector3(14, 1, 0),
      new THREE.Vector3(26, -3, 0)
    ];
    const filamentGeo = new THREE.BufferGeometry().setFromPoints(filamentPoints);
    const filamentMat = new THREE.LineBasicMaterial({ color: 0xfacc15, linewidth: 2 });
    this.mrnaFilamentMesh = new THREE.Line(filamentGeo, filamentMat);
    this.nanoscaleGroup.add(this.mrnaFilamentMesh);
  }

  private createBacteriophage3D(): THREE.Group {
    const group = new THREE.Group();
    const headGeo = new THREE.IcosahedronGeometry(7, 0);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.2, metalness: 0.6 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 10;
    group.add(head);

    const sheathGeo = new THREE.CylinderGeometry(1.6, 1.6, 10, 8);
    const sheathMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8 });
    const sheath = new THREE.Mesh(sheathGeo, sheathMat);
    sheath.position.y = 2;
    group.add(sheath);

    for (let l = 0; l < 6; l++) {
      const legGeo = new THREE.CylinderGeometry(0.4, 0.4, 9, 6);
      const legMat = new THREE.MeshStandardMaterial({ color: 0x64748b });
      const leg = new THREE.Mesh(legGeo, legMat);
      const angle = (l * Math.PI * 2) / 6;
      leg.position.set(Math.cos(angle) * 3.0, -5, Math.sin(angle) * 3.0);
      leg.rotation.z = Math.PI / 4;
      leg.rotation.y = angle;
      group.add(leg);
    }
    return group;
  }

  private createCoronavirus3D(): THREE.Group {
    const group = new THREE.Group();
    const envelopeGeo = new THREE.SphereGeometry(10, 16, 16);
    const envelopeMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35, emissive: 0x450a0a });
    const envelope = new THREE.Mesh(envelopeGeo, envelopeMat);
    group.add(envelope);

    for (let s = 0; s < 18; s++) {
      const phi = Math.acos(-1 + (2 * s) / 18);
      const theta = Math.sqrt(18 * Math.PI) * phi;
      const spikeGeo = new THREE.ConeGeometry(1.6, 4.5, 6);
      const spikeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x78350f });
      const spike = new THREE.Mesh(spikeGeo, spikeMat);
      spike.position.setFromSphericalCoords(11, phi, theta);
      spike.lookAt(spike.position.clone().multiplyScalar(2));
      group.add(spike);
    }
    return group;
  }

  private createAntibody3D(): THREE.Group {
    const group = new THREE.Group();
    const stemGeo = new THREE.CylinderGeometry(1.0, 1.0, 8, 6);
    const mat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 });

    const stem = new THREE.Mesh(stemGeo, mat);
    stem.position.y = -3;
    group.add(stem);

    const arm1 = new THREE.Mesh(stemGeo, mat);
    arm1.position.set(-2.8, 3, 0);
    arm1.rotation.z = Math.PI / 3;
    group.add(arm1);

    const arm2 = new THREE.Mesh(stemGeo, mat);
    arm2.position.set(2.8, 3, 0);
    arm2.rotation.z = -Math.PI / 3;
    group.add(arm2);

    return group;
  }

  private createMacrophage3D(): THREE.Group {
    const group = new THREE.Group();
    const bodyGeo = new THREE.DodecahedronGeometry(28, 2);
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      emissive: 0x064e3b,
      roughness: 0.45,
      transmission: this.qualityMode === 'eco' ? 0 : 0.5,
      transparent: true,
      opacity: 0.9
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(body);
    return group;
  }

  private setupInteractionListeners(): void {
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';

    let activePointerId: number | null = null;
    let lastPinchDist: number | null = null;

    const onPointerDown = (e: PointerEvent) => {
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      this.isPointerDown = true;
      this.pointerPrevX = e.clientX;
      this.pointerPrevY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!this.isPointerDown || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      const dx = e.clientX - this.pointerPrevX;
      const dy = e.clientY - this.pointerPrevY;

      const sensitivity = e.pointerType === 'touch' ? 0.0085 : 0.006;
      this.targetRotY -= dx * sensitivity;
      this.targetRotX = Math.max(-1.25, Math.min(1.25, this.targetRotX + dy * sensitivity));

      this.pointerPrevX = e.clientX;
      this.pointerPrevY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      activePointerId = null;
      this.isPointerDown = false;
    };

    // Two-finger pinch-to-zoom for mobile touchscreens
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (lastPinchDist !== null) {
          const delta = dist - lastPinchDist;
          if (delta > 32) {
            if (this.targetZoom <= 10) this.targetZoom = 100;
            else if (this.targetZoom <= 100) this.targetZoom = 1000;
            lastPinchDist = dist;
          } else if (delta < -32) {
            if (this.targetZoom >= 1000) this.targetZoom = 100;
            else if (this.targetZoom >= 100) this.targetZoom = 10;
            lastPinchDist = dist;
          }
        } else {
          lastPinchDist = dist;
        }
      }
    };

    const onTouchEnd = () => {
      lastPinchDist = null;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.deltaY > 0) {
        if (this.targetZoom >= 1000) this.targetZoom = 100;
        else if (this.targetZoom >= 100) this.targetZoom = 10;
      } else {
        if (this.targetZoom <= 10) this.targetZoom = 100;
        else if (this.targetZoom <= 100) this.targetZoom = 1000;
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd, { passive: true });
    dom.addEventListener('wheel', onWheel, { passive: false });

    this.cleanupListeners = () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      dom.removeEventListener('wheel', onWheel);
    };
  }

  public triggerCleavageFlash(codonIndex: number = -1): void {
    this.cleavageFlashTimer = 1.25;
    if (codonIndex >= 0 && this.dnaRungMeshes.length > 0) {
      this.activeFlashRungIndex = codonIndex % this.dnaRungMeshes.length;
    } else {
      this.activeFlashRungIndex = -1;
    }
  }

  public resetCamera(isNanoscale: boolean = false): void {
    if (isNanoscale) {
      this.targetRotX = 0.08;
      this.targetRotY = 0.15;
    } else {
      this.targetRotX = 0.22;
      this.targetRotY = 0.35;
    }
    this.targetLookAt.set(0, 0, 0);
  }

  public setZoom(zoom: number): void {
    this.targetZoom = zoom;
  }

  public getZoom(): number {
    return this.targetZoom;
  }

  public resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  /**
   * Projects a 3D world position into 2D screen space (width, height)
   */
  public projectToScreen(x: number, y: number, z: number): { x: number; y: number; visible: boolean } {
    const v = this.tempProjVec.set(x, y, z);
    v.project(this.camera);

    const w = this.renderer.domElement.clientWidth;
    const h = this.renderer.domElement.clientHeight;

    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z < 1.0
    };
  }

  /**
   * Main Render Loop with STRICT Scale Isolation & Clean Organelle Spacing
   */
  public update(
    dt: number,
    physicsEngine: CellPhysicsEngine,
    metabolicState: MetabolicState,
    immuneEngine: ImmuneSystemEngine,
    geneticsInfo: { gfpActive: boolean; flagellinActive: boolean; isSickleCell: boolean; isThermostable: boolean },
    activeMode: string
  ): void {
    if (this.isContextLost) {
      return;
    }

    const time = this.clock.getElapsedTime();

    // Exponential damped interpolation (frame-rate independent smooth fly-through)
    const rotAlpha = 1 - Math.exp(-12 * dt);
    const zoomAlpha = 1 - Math.exp(-5.5 * dt);
    const camAlpha = 1 - Math.exp(-5.0 * dt);

    // Subtle slow camera drift when on the Lab Hub home screen
    if (this.autoOrbit && !this.isPointerDown) {
      this.targetRotY += dt * 0.14;
      this.targetRotX = 0.18 + Math.sin(time * 0.25) * 0.06;
    }

    this.rotX += (this.targetRotX - this.rotX) * rotAlpha;
    this.rotY += (this.targetRotY - this.rotY) * rotAlpha;
    this.currentZoom += (this.targetZoom - this.currentZoom) * zoomAlpha;

    const isTissue = activeMode === 'tissue_swarm';
    const isNanoscale = !isTissue && (this.currentZoom >= 300 || activeMode === 'dna_lab');
    const isMacro = !isTissue && !isNanoscale && this.currentZoom <= 30;
    const isCellular = !isTissue && !isNanoscale && !isMacro;

    // Reset camera to a crisp front-facing studio angle whenever entering DNA/CRISPR Lab
    if (isNanoscale && !this.lastWasNanoscale) {
      this.targetRotX = 0.08;
      this.targetRotY = 0.15;
    }
    this.lastWasNanoscale = isNanoscale;

    // Strict visibility gating
    this.tissueGroup.visible = isTissue;
    this.macroGroup.visible = isMacro;
    this.cellularGroup.visible = isCellular || (isMacro && !physicsEngine.isBurst);
    this.nanoscaleGroup.visible = isNanoscale;

    // Responsive aspect-ratio framing so portrait phones see the full DNA helix,
    // full ribosome, and full 3D cell without horizontal clipping.
    const aspect = this.camera.aspect || 1;
    const portraitScale = aspect < 1 ? Math.min(2.15, Math.max(1.15, (1 / aspect) * 0.85)) : 1;

    if (isTissue) {
      this.targetCamDistance = 560 * (aspect < 1 ? Math.min(1.6, portraitScale * 0.82) : 1);
      this.targetFov = 48;
      this.targetLookAt.set(0, 0, 0);
    } else if (isNanoscale) {
      // Pull back cleanly on portrait screens and shift look target slightly downward
      // so both the DNA double helix and Ribosome sit clearly above the bottom codon ribbon.
      this.targetCamDistance = aspect < 1 ? 215 * portraitScale : 205;
      this.targetFov = 42;
      this.targetLookAt.set(0, aspect < 1 ? -18 : -4, 0);
      if (this.dnaHelixGroup && this.ribosomeGroup) {
        if (aspect < 1) {
          this.dnaHelixGroup.position.set(-34, 18, 0);
          this.ribosomeGroup.position.set(34, 14, 0);
        } else {
          this.dnaHelixGroup.position.set(-30, 0, 0);
          this.ribosomeGroup.position.set(30, -3, 0);
        }
      }
      if (this.mrnaFilamentMesh) {
        const dnaPos = this.dnaHelixGroup?.position ?? new THREE.Vector3(-30, 0, 0);
        const riboPos = this.ribosomeGroup?.position ?? new THREE.Vector3(30, -3, 0);
        const posAttr = this.mrnaFilamentMesh.geometry.attributes.position;
        posAttr.setXYZ(0, dnaPos.x + 16, dnaPos.y + 4, 0);
        posAttr.setXYZ(1, (dnaPos.x + riboPos.x) * 0.5 - 6, dnaPos.y + 10, 6);
        posAttr.setXYZ(2, (dnaPos.x + riboPos.x) * 0.5 + 8, riboPos.y + 2, 0);
        posAttr.setXYZ(3, riboPos.x, riboPos.y, 0);
        posAttr.needsUpdate = true;
      }
    } else if (isMacro) {
      this.targetCamDistance = 1250 * (aspect < 1 ? Math.min(1.4, portraitScale * 0.72) : 1);
      this.targetFov = 50;
      this.targetLookAt.set(0, 0, 0);
    } else if (activeMode === 'immune_defense') {
      this.targetCamDistance = 620 * (aspect < 1 ? Math.min(1.65, portraitScale * 0.85) : 1);
      this.targetFov = 48;
      this.targetLookAt.set(0, 0, 0);
    } else {
      this.targetCamDistance = 500 * (aspect < 1 ? Math.min(1.85, portraitScale * 0.92) : 1);
      this.targetFov = 45;
      this.targetLookAt.set(0, 0, 0);
    }

    this.cameraDistance += (this.targetCamDistance - this.cameraDistance) * camAlpha;
    this.currentFov += (this.targetFov - this.currentFov) * camAlpha;
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
    this.currentLookAt.lerp(this.targetLookAt, camAlpha);

    this.camera.position.x = this.currentLookAt.x + Math.sin(this.rotY) * Math.cos(this.rotX) * this.cameraDistance;
    this.camera.position.y = this.currentLookAt.y + Math.sin(this.rotX) * this.cameraDistance;
    this.camera.position.z = this.currentLookAt.z + Math.cos(this.rotY) * Math.cos(this.rotX) * this.cameraDistance;
    this.camera.lookAt(this.currentLookAt);

    // 0. Tissue Swarm Updates
    if (isTissue) {
      this.updateTissueGroup(dt, time, immuneEngine);
    }

    // 1. Nanoscale Studio Updates
    if (isNanoscale) {
      if (this.cleavageFlashTimer > 0) {
        this.cleavageFlashTimer = Math.max(0, this.cleavageFlashTimer - dt);
      }
      if (this.dnaHelixGroup) {
        this.dnaHelixGroup.rotation.y += dt * (this.cleavageFlashTimer > 0 ? 1.8 : 0.38);
        const flashPulse = this.cleavageFlashTimer > 0 ? 1 + Math.sin(this.cleavageFlashTimer * 24) * 0.06 : 1;
        this.dnaHelixGroup.scale.set(flashPulse, flashPulse, flashPulse);
        for (let r = 0; r < this.dnaRungMeshes.length; r++) {
          const [rung1, rung2] = this.dnaRungMeshes[r];
          const isTargetRung =
            this.cleavageFlashTimer > 0 &&
            (this.activeFlashRungIndex < 0 || r === this.activeFlashRungIndex);
          const intensity = isTargetRung
            ? 2.2 + Math.sin(this.cleavageFlashTimer * 30) * 0.8
            : 0.42;
          const scaleXZ = isTargetRung ? 1.65 : 1.0;
          if (rung1.material instanceof THREE.MeshStandardMaterial) {
            rung1.material.emissiveIntensity = intensity;
          }
          if (rung2.material instanceof THREE.MeshStandardMaterial) {
            rung2.material.emissiveIntensity = intensity;
          }
          rung1.scale.set(scaleXZ, 1, scaleXZ);
          rung2.scale.set(scaleXZ, 1, scaleXZ);
        }
      }
      if (this.ribosomeGroup) {
        this.ribosomeGroup.rotation.y = Math.sin(time * 0.4) * 0.12;
      }
      if (!this.autoOrbit && this.showCalloutsProjection) {
        this.updateNanoscaleCallouts();
      } else if (this.projectedCallouts.length > 0) {
        this.projectedCallouts = [];
      }
    }

    // 2. Cellular Scale Updates
    if (this.cellularGroup.visible) {
      const phase = metabolicState.cellCyclePhase;
      const progress = metabolicState.cycleProgress;
      const isMitotic = (phase === 'M' || phase === 'Cytokinesis') && !physicsEngine.isBurst && !physicsEngine.isApoptotic;
      const mitosisT = isMitotic ? Math.max(0, Math.min(1, (progress - 82) / 18)) : 0;
      const cytoT = phase === 'Cytokinesis' && !physicsEngine.isBurst && !physicsEngine.isApoptotic
        ? Math.max(0, Math.min(1, (progress - 93) / 7))
        : 0;

      // Soft-Body Deformable Membrane (with Mitosis elongation/pinching & Apoptosis blebbing)
      if (this.membraneGeometry && this.originalMembranePositions && this.membraneMesh) {
        const isHypertonic = metabolicState.osmoticPressure > 360;
        const needsVertexDeform =
          isMitotic || physicsEngine.isApoptotic || isHypertonic || physicsEngine.isBurst;
        const baseScale = physicsEngine.isBurst
          ? 0.001
          : (physicsEngine.currentRadius / physicsEngine.baseRadius) * 0.92;

        if (this.qualityMode === 'eco' && !needsVertexDeform) {
          // On mobile Eco mode, avoid per-frame CPU vertex deformation & computeVertexNormals()
          // on the 1,813-vertex sphere during normal breathing. Use smooth GPU transform instead.
          if (this.membraneWasDeformed) {
            const posAttr = this.membraneGeometry.attributes.position;
            (posAttr.array as Float32Array).set(this.originalMembranePositions);
            posAttr.needsUpdate = true;
            this.membraneGeometry.computeVertexNormals();
            this.membraneWasDeformed = false;
          }
          const breathe = 1 + Math.sin(time * 1.6) * 0.014;
          this.membraneMesh.scale.set(
            baseScale * breathe,
            baseScale / Math.sqrt(breathe),
            baseScale * breathe
          );
        } else {
          this.membraneMesh.scale.set(1, 1, 1);
          this.membraneDeformAccum += dt;
          const shouldUpdate =
            this.qualityMode !== 'eco' || this.membraneDeformAccum >= 0.05 || !this.membraneWasDeformed;

          if (shouldUpdate) {
            this.membraneDeformAccum = 0;
            this.membraneWasDeformed = true;
            const posAttr = this.membraneGeometry.attributes.position;
            const count = posAttr.count;
            const wrinkleAmplitude = isHypertonic ? 8 : 1.8;
            const elongateX = 1.0 + mitosisT * 0.56;
            const blebAmp = physicsEngine.isApoptotic ? 14 * Math.sin(physicsEngine.apoptosisProgress * Math.PI) : 0;

            for (let i = 0; i < count; i++) {
              const ox = this.originalMembranePositions[i * 3];
              const oy = this.originalMembranePositions[i * 3 + 1];
              const oz = this.originalMembranePositions[i * 3 + 2];

              const wave = Math.sin(ox * 0.04 + time * 1.8) * Math.cos(oz * 0.04 + time * 1.4) * wrinkleAmplitude;
              const bleb = blebAmp > 0
                ? Math.pow(Math.abs(Math.sin(ox * 0.08 + time * 2.5) * Math.cos(oy * 0.08 - time * 2.1)), 2) * blebAmp
                : 0;

              const pinch = cytoT > 0
                ? 1.0 - cytoT * 0.78 * Math.exp(-(ox * ox) / (44 * 44))
                : 1.0;

              posAttr.setXYZ(
                i,
                (ox * elongateX + wave + (ox >= 0 ? bleb : -bleb)) * baseScale,
                (oy * pinch + wave + (oy >= 0 ? bleb : -bleb)) * baseScale,
                (oz * pinch + wave + (oz >= 0 ? bleb : -bleb)) * baseScale
              );
            }
            posAttr.needsUpdate = true;
            this.membraneGeometry.computeVertexNormals();
          }
        }
      }

      // Cleavage Furrow Ring during Mitosis / Cytokinesis
      if (this.cleavageFurrowRing) {
        this.cleavageFurrowRing.visible = isMitotic;
        if (isMitotic) {
          const ringScale = Math.max(0.22, 1.0 - cytoT * 0.75);
          this.cleavageFurrowRing.scale.set(ringScale, ringScale, ringScale);
          this.cleavageFurrowRing.rotation.x += dt * 1.8;
        }
      }

      // Daughter Nucleus separation during Mitosis / Cytokinesis
      if (this.nucleusMesh) {
        this.nucleusMesh.position.x = isMitotic ? mitosisT * 52 : 0;
        this.nucleusMesh.rotation.y += dt * (isMitotic ? 0.45 : 0.03);
      }
      if (this.daughterNucleusMesh) {
        this.daughterNucleusMesh.visible = isMitotic;
        if (isMitotic) {
          this.daughterNucleusMesh.position.set(-mitosisT * 52, 0, 0);
          this.daughterNucleusMesh.rotation.y -= dt * 0.45;
          const dScale = 0.65 + mitosisT * 0.35;
          this.daughterNucleusMesh.scale.set(dScale, dScale, dScale);
        }
      }

      // Caspase-Cascade Particle Cloud during Apoptosis
      if (this.caspasePoints) {
        this.caspasePoints.visible = physicsEngine.isApoptotic;
        if (physicsEngine.isApoptotic) {
          this.caspasePoints.rotation.y += dt * 0.8;
          this.caspasePoints.rotation.x += dt * 0.4;
          const shrink = Math.max(0.35, 1.0 - physicsEngine.apoptosisProgress * 0.6);
          this.caspasePoints.scale.set(shrink, shrink, shrink);
        }
      }

      // ATP Synthase Rotor
      if (this.atpSynthaseRotor1) {
        const rotorSpeed = (metabolicState.atpSynthaseRpm / 60) * Math.PI * 2 * dt;
        this.atpSynthaseRotor1.rotation.y += rotorSpeed;
      }

      // GFP Lighting
      if (this.gfpLight) {
        const targetGfp = geneticsInfo.gfpActive ? 2.4 : 0.05;
        this.gfpLight.intensity += (targetGfp - this.gfpLight.intensity) * 0.1;
      }

      // Flagellin Whip
      if (this.flagellumMesh) {
        this.flagellumMesh.visible = geneticsInfo.flagellinActive;
        if (geneticsInfo.flagellinActive) {
          const posAttr = this.flagellumMesh.geometry.attributes.position;
          for (let p = 0; p < posAttr.count; p++) {
            const wave = Math.sin(time * 8 - p * 0.35) * (p * 0.6);
            posAttr.setY(p, wave);
            posAttr.setZ(p, Math.cos(time * 8 - p * 0.35) * (p * 0.45));
          }
          posAttr.needsUpdate = true;
        }
      }

      // Subtle Organelle Drift & Vesicle Budding from Golgi toward Membrane
      if (this.golgiGroup) this.golgiGroup.rotation.y = Math.PI / 5 + Math.sin(time * 0.4) * 0.05;
      if (this.vesicles.length > 0) {
        for (let v = 0; v < this.vesicles.length; v++) {
          const cycle = ((time * 0.22 + v * 0.17) % 1);
          const x = -72 - cycle * 66;
          const y = 8 + Math.sin(cycle * Math.PI * 2 + v) * 14;
          const z = -14 + Math.cos(v * 1.4) * 12;
          this.vesicles[v].position.set(x, y, z);
          const vesScale = 0.65 + (1 - Math.abs(cycle - 0.5) * 1.8) * 0.45;
          this.vesicles[v].scale.set(vesScale, vesScale, vesScale);
        }
      }
      if (this.mitoCoreMat) {
        const atpNorm = Math.max(0.15, Math.min(1.4, metabolicState.atp / 100));
        this.mitoCoreMat.emissiveIntensity = 0.35 + atpNorm * 0.85 + Math.sin(time * 3.2) * 0.15;
      }

      // Fluorescence ATP-synced bioluminescent pulse
      if (this.opticalFilter === 'fluorescence') {
        const atpFactor = Math.max(0.25, Math.min(1.6, metabolicState.atp / 100));
        const pulse = 0.85 + 0.25 * Math.sin(time * 3.4);
        const targetIntensity = 0.85 * atpFactor * pulse;
        for (const mito of [this.mitochondria1, this.mitochondria2]) {
          mito?.traverse((obj) => {
            if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
              obj.material.emissiveIntensity = targetIntensity;
            }
          });
        }
      }

      // Interactive 3D Cross-Section Slicer & Laser Rim
      const cellRadius = physicsEngine.isBurst
        ? 0
        : 160 * (physicsEngine.currentRadius / physicsEngine.baseRadius) * 0.92;
      if (this.sliceEnabled && this.sliceOffset < 0.99 && !physicsEngine.isBurst && cellRadius > 10) {
        const planePos = this.sliceOffset * cellRadius;
        if (this.sliceAxis === 'x') {
          this.clipPlane.normal.set(-1, 0, 0);
        } else if (this.sliceAxis === 'y') {
          this.clipPlane.normal.set(0, -1, 0);
        } else {
          this.clipPlane.normal.set(0, 0, -1);
        }
        this.clipPlane.constant = planePos;

        if (this.sliceRingMesh && this.sliceRingMaterial) {
          const rSq = cellRadius * cellRadius - planePos * planePos;
          if (rSq > 16) {
            const ringRadius = Math.sqrt(rSq);
            this.sliceRingMesh.visible = true;
            this.sliceRingMesh.scale.set(ringRadius, ringRadius, 1);
            this.sliceRingMesh.position.set(
              this.sliceAxis === 'x' ? planePos : 0,
              this.sliceAxis === 'y' ? planePos : 0,
              this.sliceAxis === 'z' ? planePos : 0
            );
            if (this.sliceAxis === 'x') {
              this.sliceRingMesh.rotation.set(0, Math.PI / 2, 0);
            } else if (this.sliceAxis === 'y') {
              this.sliceRingMesh.rotation.set(Math.PI / 2, 0, 0);
            } else {
              this.sliceRingMesh.rotation.set(0, 0, 0);
            }
            this.sliceRingMaterial.color.setHex(
              this.opticalFilter === 'fluorescence' ? 0x00ffaa : this.opticalFilter === 'sem' ? 0xe2e8f0 : 0x22d3ee
            );
            this.sliceRingMaterial.opacity = 0.72 + 0.2 * Math.sin(time * 5);
          } else {
            this.sliceRingMesh.visible = false;
          }
        }
      } else {
        this.clipPlane.constant = 5000;
        if (this.sliceRingMesh) {
          this.sliceRingMesh.visible = false;
        }
      }

      // Update Real-Time Projected Screen Coordinates for Callouts
      if (!this.autoOrbit && this.showCalloutsProjection) {
        this.updateProjectedCallouts(metabolicState, geneticsInfo);
      } else if (this.projectedCallouts.length > 0) {
        this.projectedCallouts = [];
      }
    } else if (!isNanoscale) {
      this.projectedCallouts = [];
    }

    // 3. Extracellular Pathogens & Immune Updates
    const activeVirions = immuneEngine.state.virionsExtracellular;
    const currentVirionIds = new Set(activeVirions.map(v => v.id));

    for (const [id, mesh] of this.virionMeshes.entries()) {
      if (!currentVirionIds.has(id)) {
        this.cellularGroup.remove(mesh);
        this.macroGroup.remove(mesh);
        this.virionMeshes.delete(id);
      }
    }

    for (const v of activeVirions) {
      let vMesh = this.virionMeshes.get(v.id);
      if (!vMesh) {
        vMesh = v.type === 'bacteriophage' ? this.createBacteriophage3D() : this.createCoronavirus3D();
        if (this.opticalFilter === 'fluorescence') {
          this.applyMaterialStyle(vMesh, { color: 0xff2a6d, emissive: 0xff2a6d, emissiveIntensity: 1.45 });
        } else if (this.opticalFilter === 'phase_contrast') {
          this.applyMaterialStyle(vMesh, { color: 0xcbd5e1, emissive: 0x1e293b, emissiveIntensity: 0.35, roughness: 0.22 });
        } else if (this.opticalFilter === 'sem') {
          this.applyMaterialStyle(vMesh, { color: 0x94a3b8, emissive: 0x0f172a, emissiveIntensity: 0.06, roughness: 0.72 });
        }
        this.cellularGroup.add(vMesh);
        this.virionMeshes.set(v.id, vMesh);
      }
      vMesh.position.set(v.x, v.y, 0);
      vMesh.rotation.z = v.angle;
    }

    const activeAntibodies = immuneEngine.state.antibodies;
    const currentAntibodyIds = new Set(activeAntibodies.map(a => a.id));

    for (const [id, mesh] of this.antibodyMeshes.entries()) {
      if (!currentAntibodyIds.has(id)) {
        this.cellularGroup.remove(mesh);
        this.antibodyMeshes.delete(id);
      }
    }

    for (const ab of activeAntibodies) {
      let abMesh = this.antibodyMeshes.get(ab.id);
      if (!abMesh) {
        abMesh = this.createAntibody3D();
        this.cellularGroup.add(abMesh);
        this.antibodyMeshes.set(ab.id, abMesh);
      }
      abMesh.position.set(ab.x, ab.y, 0);
    }

    const activeMacros = immuneEngine.state.macrophages;
    const currentMacroIds = new Set(activeMacros.map(m => m.id));

    for (const [id, mesh] of this.macrophageMeshes.entries()) {
      if (!currentMacroIds.has(id)) {
        this.cellularGroup.remove(mesh);
        this.macrophageMeshes.delete(id);
      }
    }

    for (const macro of activeMacros) {
      let mMesh = this.macrophageMeshes.get(macro.id);
      if (!mMesh) {
        mMesh = this.createMacrophage3D();
        this.cellularGroup.add(mMesh);
        this.macrophageMeshes.set(macro.id, mMesh);
      }
      mMesh.position.set(macro.x, macro.y, 0);
      mMesh.rotation.z += dt * 0.15;
    }

    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Renders Multi-Cell Tissue Ecology: translucent cells, gap-junction filaments,
   * expanding Cytokine/Interferon wave rings, and autonomous 3D Macrophages & T-Cells.
   */
  private updateTissueGroup(dt: number, time: number, immuneEngine: ImmuneSystemEngine): void {
    const tState = immuneEngine.tissueState;

    // 1. Tissue Cells
    const activeCellIds = new Set(tState.cells.map(c => c.id));
    for (const [id, mesh] of this.tissueCellMeshes.entries()) {
      if (!activeCellIds.has(id)) {
        this.tissueGroup.remove(mesh);
        this.tissueCellMeshes.delete(id);
      }
    }

    for (const cell of tState.cells) {
      let mesh = this.tissueCellMeshes.get(cell.id);
      if (!mesh) {
        const geo = new THREE.SphereGeometry(cell.radius, 24, 24);
        const mat = new THREE.MeshPhysicalMaterial({
          color: 0x10b981,
          emissive: 0x064e3b,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.62,
          roughness: 0.25,
          transmission: this.qualityMode === 'eco' ? 0 : 0.35
        });
        mesh = new THREE.Mesh(geo, mat);
        // Inner nucleus core
        const nucGeo = new THREE.SphereGeometry(cell.radius * 0.36, 14, 14);
        const nucMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0369a1,
          emissiveIntensity: 0.6
        });
        const nuc = new THREE.Mesh(nucGeo, nucMat);
        mesh.add(nuc);
        this.tissueGroup.add(mesh);
        this.tissueCellMeshes.set(cell.id, mesh);
      }

      mesh.visible = !cell.isCleared;
      if (cell.isCleared) continue;

      mesh.position.set(cell.x, cell.y, cell.z);
      const breathe = 1 + Math.sin(time * 2.2 + cell.x * 0.05) * 0.035;
      mesh.scale.set(breathe, breathe, breathe);

      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      if (cell.status === 'critical') {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0x991b1b);
        mat.emissiveIntensity = 0.75 + Math.sin(time * 8) * 0.25;
      } else if (cell.status === 'infected') {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0x92400e);
        mat.emissiveIntensity = 0.6;
      } else if (cell.interferonLevel > 0.25) {
        mat.color.setHex(0x38bdf8);
        mat.emissive.setHex(0x0284c7);
        mat.emissiveIntensity = 0.55;
      } else {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x065f46);
        mat.emissiveIntensity = 0.38;
      }
    }

    // 2. Gap-Junction Filaments
    const linkPoints: number[] = [];
    for (const [idxA, idxB] of tState.links) {
      const a = tState.cells[idxA];
      const b = tState.cells[idxB];
      if (!a || !b || a.isCleared || b.isCleared) continue;
      linkPoints.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }

    if (!this.tissueLinksLine) {
      const geo = new THREE.BufferGeometry();
      const mat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28
      });
      this.tissueLinksLine = new THREE.LineSegments(geo, mat);
      this.tissueGroup.add(this.tissueLinksLine);
    }
    this.tissueLinksLine.geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(linkPoints, 3)
    );

    // 3. Expanding Concentric Cytokine / Interferon Wave Rings
    const activeRingIds = new Set(tState.cytokineSignals.map(s => s.id));
    for (const [id, ring] of this.cytokineRingMeshes.entries()) {
      if (!activeRingIds.has(id)) {
        this.tissueGroup.remove(ring);
        this.cytokineRingMeshes.delete(id);
      }
    }

    for (const sig of tState.cytokineSignals) {
      let ring = this.cytokineRingMeshes.get(sig.id);
      if (!ring) {
        const geo = new THREE.RingGeometry(0.92, 1.0, 36);
        const mat = new THREE.MeshBasicMaterial({
          color: sig.kind === 'interferon' ? 0x38bdf8 : 0xf97316,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65
        });
        ring = new THREE.Mesh(geo, mat);
        this.tissueGroup.add(ring);
        this.cytokineRingMeshes.set(sig.id, ring);
      }
      ring.position.set(sig.originX, sig.originY, sig.originZ);
      ring.scale.set(sig.radius, sig.radius, 1);
      (ring.material as THREE.MeshBasicMaterial).opacity = sig.intensity * 0.65;
    }

    // 4. Autonomous 3D Macrophages & Cytotoxic T-Cells
    const activeDefIds = new Set(tState.defenders.map(d => d.id));
    for (const [id, group] of this.tissueDefenderMeshes.entries()) {
      if (!activeDefIds.has(id)) {
        this.tissueGroup.remove(group);
        this.tissueDefenderMeshes.delete(id);
      }
    }

    for (const def of tState.defenders) {
      let group = this.tissueDefenderMeshes.get(def.id);
      if (!group) {
        group = new THREE.Group();
        if (def.role === 'macrophage') {
          const bodyGeo = new THREE.IcosahedronGeometry(def.radius, 2);
          const bodyMat = new THREE.MeshStandardMaterial({
            color: 0x6366f1,
            emissive: 0x4338ca,
            emissiveIntensity: 0.65,
            roughness: 0.3,
            transparent: true,
            opacity: 0.88
          });
          const body = new THREE.Mesh(bodyGeo, bodyMat);
          group.add(body);

          // Glowing pseudopods
          for (let p = 0; p < 6; p++) {
            const pGeo = new THREE.ConeGeometry(5, 16, 8);
            const pMat = new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x0284c7,
              emissiveIntensity: 0.8
            });
            const pod = new THREE.Mesh(pGeo, pMat);
            const angle = (p * Math.PI * 2) / 6;
            pod.position.set(Math.cos(angle) * def.radius, Math.sin(angle) * def.radius, 0);
            pod.rotation.z = angle - Math.PI / 2;
            group.add(pod);
          }
        } else {
          // Cytotoxic T-Cell
          const tGeo = new THREE.OctahedronGeometry(def.radius, 1);
          const tMat = new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x0891b2,
            emissiveIntensity: 0.85,
            roughness: 0.2
          });
          group.add(new THREE.Mesh(tGeo, tMat));
        }
        this.tissueGroup.add(group);
        this.tissueDefenderMeshes.set(def.id, group);
      }

      group.position.set(def.x, def.y, def.z);
      group.rotation.z += dt * (def.role === 't_cell' ? 1.8 : 0.7);
      const lungeScale = 1 + Math.sin(def.lungePhase) * 0.08;
      group.scale.set(lungeScale, lungeScale, lungeScale);
    }

    // 5. Tissue Extracellular Virions
    const activeVirIds = new Set(tState.virions.map(v => v.id));
    for (const [id, mesh] of this.tissueVirionMeshes.entries()) {
      if (!activeVirIds.has(id)) {
        this.tissueGroup.remove(mesh);
        this.tissueVirionMeshes.delete(id);
      }
    }

    for (const v of tState.virions) {
      let mesh = this.tissueVirionMeshes.get(v.id);
      if (!mesh) {
        const geo = new THREE.IcosahedronGeometry(5.5, 0);
        const mat = new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xbe123c,
          emissiveIntensity: 0.9
        });
        mesh = new THREE.Mesh(geo, mat);
        this.tissueGroup.add(mesh);
        this.tissueVirionMeshes.set(v.id, mesh);
      }
      mesh.position.set(v.x, v.y, v.z);
      mesh.rotation.x += dt * 2;
      mesh.rotation.y += dt * 1.5;
    }
  }

  /**
   * Projects 3D organelle world positions to 2D screen positions for tracking callouts
   */
  private updateProjectedCallouts(
    metabolicState: MetabolicState,
    geneticsInfo: { flagellinActive: boolean }
  ): void {
    const list: OrganelleScreenPos[] = [];

    // Mitochondria 1
    if (this.mitochondria1) {
      const pos = this.mitochondria1.position;
      const proj = this.projectToScreen(pos.x + 18, pos.y - 12, pos.z);
      list.push({
        id: 'mito',
        name: 'Mitochondria (F0/F1 Turbine)',
        detail: `${metabolicState.atpSynthaseRpm} RPM | ΔΨ ${metabolicState.protonGradient.toFixed(0)}%`,
        screenX: proj.x,
        screenY: proj.y,
        color: '#facc15',
        visible: proj.visible
      });
    }

    // Nucleus (offset upwards so it does not cover chromatin center)
    if (this.nucleusMesh) {
      const pos = this.nucleusMesh.position;
      const proj = this.projectToScreen(pos.x, pos.y + 42, pos.z);
      list.push({
        id: 'nuc',
        name: 'Nucleus (DNA Vault)',
        detail: 'Active Nuclear Pores',
        screenX: proj.x,
        screenY: proj.y,
        color: '#818cf8',
        visible: proj.visible
      });
    }

    // Golgi
    if (this.golgiGroup) {
      const pos = this.golgiGroup.position;
      const proj = this.projectToScreen(pos.x - 22, pos.y + 18, pos.z);
      list.push({
        id: 'golgi',
        name: 'Golgi Complex',
        detail: 'Transport Vesicle Secretion',
        screenX: proj.x,
        screenY: proj.y,
        color: '#ec4899',
        visible: proj.visible
      });
    }

    // Lysosome
    if (this.lysosomes.length > 0) {
      const pos = this.lysosomes[0].position;
      const proj = this.projectToScreen(pos.x + 10, pos.y + 12, pos.z);
      list.push({
        id: 'lyso',
        name: 'Lysosome',
        detail: 'pH 4.8',
        screenX: proj.x,
        screenY: proj.y,
        color: '#ef4444',
        visible: proj.visible
      });
    }

    // Rough ER
    if (this.erGroup) {
      const pos = this.erGroup.position;
      const proj = this.projectToScreen(pos.x + 18, pos.y + 22, pos.z);
      list.push({
        id: 'er',
        name: 'ER',
        detail: 'Protein Factory',
        screenX: proj.x,
        screenY: proj.y,
        color: '#6366f1',
        visible: proj.visible
      });
    }

    // Flagellin
    if (geneticsInfo.flagellinActive && this.flagellumMesh) {
      const proj = this.projectToScreen(-155, 0, 0);
      list.push({
        id: 'flag',
        name: 'Flagellum',
        detail: 'Movement Active',
        screenX: proj.x,
        screenY: proj.y,
        color: '#38bdf8',
        visible: proj.visible
      });
    }

    this.projectedCallouts = list;
  }

  private updateNanoscaleCallouts(): void {
    const list: OrganelleScreenPos[] = [];
    if (this.dnaHelixGroup) {
      const p = this.dnaHelixGroup.position;
      const proj = this.projectToScreen(p.x - 4, p.y + 58, p.z);
      list.push({
        id: 'dna_helix',
        name: 'DNA Double Helix',
        detail: 'Genetic Blueprint',
        screenX: proj.x,
        screenY: proj.y,
        color: '#38bdf8',
        visible: proj.visible
      });
    }
    if (this.mrnaFilamentMesh) {
      const dnaP = this.dnaHelixGroup?.position ?? new THREE.Vector3(-30, 0, 0);
      const riboP = this.ribosomeGroup?.position ?? new THREE.Vector3(30, -3, 0);
      const proj = this.projectToScreen((dnaP.x + riboP.x) * 0.5, (dnaP.y + riboP.y) * 0.5 + 8, 4);
      list.push({
        id: 'mrna',
        name: 'mRNA Strand',
        detail: 'Message Copy',
        screenX: proj.x,
        screenY: proj.y,
        color: '#facc15',
        visible: proj.visible
      });
    }
    if (this.ribosomeGroup) {
      const p = this.ribosomeGroup.position;
      const proj = this.projectToScreen(p.x + 2, p.y - 14, p.z);
      list.push({
        id: 'ribosome',
        name: 'Ribosome',
        detail: 'Protein Builder',
        screenX: proj.x,
        screenY: proj.y,
        color: '#ec4899',
        visible: proj.visible
      });
      const pepProj = this.projectToScreen(p.x + 12, p.y + 26, p.z);
      list.push({
        id: 'protein',
        name: 'Protein Chain',
        detail: 'Amino Acids',
        screenX: pepProj.x,
        screenY: pepProj.y,
        color: '#22d3ee',
        visible: pepProj.visible
      });
    }
    this.projectedCallouts = list;
  }

  public dispose(): void {
    if (this.cleanupListeners) {
      this.cleanupListeners();
      this.cleanupListeners = null;
    }

    const canvas = this.renderer.domElement;
    if (this.contextLostHandler) {
      canvas.removeEventListener('webglcontextlost', this.contextLostHandler, false);
      this.contextLostHandler = null;
    }
    if (this.contextRestoredHandler) {
      canvas.removeEventListener('webglcontextrestored', this.contextRestoredHandler, false);
      this.contextRestoredHandler = null;
    }
    this.onContextLostCallback = null;

    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });

    this.materialSnapshots.clear();
    this.renderer.dispose();
    if (this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
