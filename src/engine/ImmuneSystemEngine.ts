/**
 * ImmuneSystemEngine.ts
 * Pathogen Warfare & Cellular Immune Defense Engine:
 * - Virion Lifecycle: Bacteriophage & Enveloped Coronavirus
 * - Spike Protein Receptor Binding & Viral RNA Injection
 * - Ribosomal Hijacking & Intracellular Viral Replication
 * - Catastrophic Viral Lysis Bursting
 * - Humoral Immunity: Plasma B-Cells & Y-Shaped IgG Antibodies (Agglutination)
 * - Cellular Immunity: Phagocytic Macrophages with dynamic Pseudopodia & Acid Hydrolase Digestion
 */

import { CellPhysicsEngine } from './CellPhysicsEngine';

export type PathogenType = 'bacteriophage' | 'coronavirus';

export interface TissueCell {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  health: number;
  viralLoad: number;
  interferonLevel: number;
  status: 'healthy' | 'infected' | 'critical' | 'cleared';
  isCleared: boolean;
  cytokineCooldown: number;
}

export interface CytokineSignal {
  id: string;
  originX: number;
  originY: number;
  originZ: number;
  radius: number;
  maxRadius: number;
  intensity: number;
  kind: 'distress' | 'interferon';
}

export interface TissueDefender {
  id: string;
  role: 'macrophage' | 't_cell';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  engulfedCount: number;
  lungePhase: number;
}

export interface TissueVirion {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  isEngulfed: boolean;
}

export interface TissueState {
  cells: TissueCell[];
  links: Array<[number, number, number]>;
  cytokineSignals: CytokineSignal[];
  defenders: TissueDefender[];
  virions: TissueVirion[];
  healthyCount: number;
  infectedCount: number;
  clearedCount: number;
  activeMacrophages: number;
  tissueIntegrity: number;
  interferonTimer: number;
}

export interface Virion {
  id: string;
  type: PathogenType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  isNeutralized: boolean; // Tagged by antibodies
  antibodiesAttached: number;
  isEngulfed: boolean;
  isInjected: boolean;
  dockedAtNodeIndex: number | null;
  opacity: number;
}

export interface Antibody {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetVirionId: string | null;
  isAttached: boolean;
  life: number;
}

export interface Macrophage {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  pseudopodiaNodes: { x: number; y: number; angle: number; length: number }[];
  targetVirionId: string | null;
  engulfedCount: number;
  digestTimer: number;
}

export interface ImmuneState {
  viralLoadInternal: number;
  lysisThreshold: number;
  virionsExtracellular: Virion[];
  antibodies: Antibody[];
  macrophages: Macrophage[];
  bCellProductionRate: number; // Antibodies per second
  totalVirusesNeutralized: number;
  totalVirusesEngulfed: number;
  isHostHijacked: boolean;
}

export class ImmuneSystemEngine {
  public state: ImmuneState;
  public tissueState: TissueState;
  private idCounter: number = 0;

  constructor() {
    this.state = {
      viralLoadInternal: 0,
      lysisThreshold: 60,
      virionsExtracellular: [],
      antibodies: [],
      macrophages: [],
      bCellProductionRate: 1.8,
      totalVirusesNeutralized: 0,
      totalVirusesEngulfed: 0,
      isHostHijacked: false
    };

    this.tissueState = {
      cells: [],
      links: [],
      cytokineSignals: [],
      defenders: [],
      virions: [],
      healthyCount: 0,
      infectedCount: 0,
      clearedCount: 0,
      activeMacrophages: 0,
      tissueIntegrity: 100,
      interferonTimer: 0
    };

    // Spawn 2 initial sentinel macrophages
    this.spawnMacrophage(-280, -180);
    this.spawnMacrophage(280, 200);
    this.initTissueCluster(16);
  }

  public reset(): void {
    this.state.viralLoadInternal = 0;
    this.state.virionsExtracellular = [];
    this.state.antibodies = [];
    this.state.macrophages = [];
    this.state.totalVirusesNeutralized = 0;
    this.state.totalVirusesEngulfed = 0;
    this.state.isHostHijacked = false;
    this.spawnMacrophage(-280, -180);
    this.spawnMacrophage(280, 200);
  }

  private nextId(prefix: string): string {
    return `${prefix}_${++this.idCounter}`;
  }

  /**
   * Spawns an amoeboid Macrophage with dynamic pseudopodia tentacles
   */
  public spawnMacrophage(x: number, y: number): void {
    const nodeCount = 12;
    const pseudopodiaNodes = [];
    for (let i = 0; i < nodeCount; i++) {
      const angle = (i * Math.PI * 2) / nodeCount;
      pseudopodiaNodes.push({
        x: Math.cos(angle) * 32,
        y: Math.sin(angle) * 32,
        angle,
        length: 32
      });
    }

    this.state.macrophages.push({
      id: this.nextId('macro'),
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 36,
      pseudopodiaNodes,
      targetVirionId: null,
      engulfedCount: 0,
      digestTimer: 0
    });
  }

  /**
   * Spawns viral particles outside the cell
   */
  public spawnVirion(
    type: PathogenType = 'coronavirus',
    originX?: number,
    originY?: number
  ): void {
    const x = originX !== undefined ? originX : (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 200 + 350);
    const y = originY !== undefined ? originY : (Math.random() > 0.5 ? 1 : -1) * (Math.random() * 200 + 350);

    this.state.virionsExtracellular.push({
      id: this.nextId('virion'),
      type,
      x,
      y,
      vx: (Math.random() - 0.5) * 25,
      vy: (Math.random() - 0.5) * 25,
      radius: type === 'bacteriophage' ? 12 : 15,
      angle: Math.random() * Math.PI * 2,
      isNeutralized: false,
      antibodiesAttached: 0,
      isEngulfed: false,
      isInjected: false,
      dockedAtNodeIndex: null,
      opacity: 1.0
    });
  }

  /**
   * Fires Y-shaped IgG antibodies from activated Plasma B-Cells
   */
  public emitAntibodies(count: number = 3): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 80 + 120;
      this.state.antibodies.push({
        id: this.nextId('ab'),
        x: Math.cos(angle) * 160,
        y: Math.sin(angle) * 160,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        targetVirionId: null,
        isAttached: false,
        life: 14.0 // Seconds
      });
    }
  }

  /**
   * Main simulation step for immune warfare
   */
  public update(
    dt: number,
    cellCenterX: number,
    cellCenterY: number,
    _cellRadius: number,
    membraneNodes: { x: number; y: number }[],
    speedMultiplier: number = 1.0
  ): {
    didLysisOccur: boolean;
    virionsInjectedCount: number;
    virionsEngulfedCount: number;
    newAntibodiesSpawned: number;
  } {
    const effectiveDt = dt * speedMultiplier;
    let didLysisOccur = false;
    let virionsInjectedCount = 0;
    let virionsEngulfedCount = 0;
    let newAntibodiesSpawned = 0;

    // 1. Passive B-cell Antibody Secretion
    if (this.state.virionsExtracellular.length > 0 || this.state.viralLoadInternal > 0) {
      if (Math.random() < this.state.bCellProductionRate * effectiveDt) {
        this.emitAntibodies(2);
        newAntibodiesSpawned += 2;
      }
    }

    // 2. Intracellular Viral Hijacking & Replication
    if (this.state.isHostHijacked) {
      // Replicate internal virions at rate proportional to active viral load
      this.state.viralLoadInternal += effectiveDt * (1.2 + this.state.viralLoadInternal * 0.08);

      // Check if viral load exceeds lysis threshold
      if (this.state.viralLoadInternal >= this.state.lysisThreshold) {
        didLysisOccur = true;
        // Release progeny virions into medium
        const progenyCount = Math.floor(this.state.viralLoadInternal);
        for (let i = 0; i < Math.min(45, progenyCount); i++) {
          const angle = Math.random() * Math.PI * 2;
          const dist = Math.random() * 60 + 10;
          this.spawnVirion('coronavirus', cellCenterX + Math.cos(angle) * dist, cellCenterY + Math.sin(angle) * dist);
        }
        this.state.viralLoadInternal = 0;
        this.state.isHostHijacked = false;
      }
    }

    // 3. Update Extracellular Virions (Brownian motion & Chemotaxis toward membrane)
    for (let i = 0; i < this.state.virionsExtracellular.length; i++) {
      const v = this.state.virionsExtracellular[i];
      if (v.isEngulfed) continue;

      if (!v.isNeutralized && !v.isInjected) {
        // Non-neutralized virions drift toward host cell membrane
        const dx = cellCenterX - v.x;
        const dy = cellCenterY - v.y;
        const distToCenter = Math.hypot(dx, dy) || 1;

        // Chemotactic drift
        v.vx += (dx / distToCenter) * 18 * effectiveDt;
        v.vy += (dy / distToCenter) * 18 * effectiveDt;

        // Check docking with membrane nodes
        for (let nIdx = 0; nIdx < membraneNodes.length; nIdx++) {
          const node = membraneNodes[nIdx];
          const distToNode = Math.hypot(node.x - v.x, node.y - v.y);

          // Docking condition: close to membrane node
          if (distToNode < 18) {
            v.isInjected = true;
            v.dockedAtNodeIndex = nIdx;
            v.vx = 0;
            v.vy = 0;
            this.state.viralLoadInternal += 1;
            this.state.isHostHijacked = true;
            virionsInjectedCount++;
            break;
          }
        }
      } else if (v.isNeutralized) {
        // Agglutinated virions drift slowly with high fluid drag
        v.vx *= 0.92;
        v.vy *= 0.92;
      }

      // Position update
      v.x += v.vx * effectiveDt;
      v.y += v.vy * effectiveDt;
      v.angle += 0.4 * effectiveDt;
    }

    // 4. Update Antibodies (Targeting viral spikes)
    for (let aIdx = this.state.antibodies.length - 1; aIdx >= 0; aIdx--) {
      const ab = this.state.antibodies[aIdx];
      ab.life -= effectiveDt;
      if (ab.life <= 0) {
        this.state.antibodies.splice(aIdx, 1);
        continue;
      }

      if (!ab.isAttached) {
        // Seek nearest active virion
        let closestVirion: Virion | null = null;
        let closestDist = Infinity;

        for (const v of this.state.virionsExtracellular) {
          if (!v.isEngulfed && v.antibodiesAttached < 3) {
            const dist = Math.hypot(v.x - ab.x, v.y - ab.y);
            if (dist < closestDist) {
              closestDist = dist;
              closestVirion = v;
            }
          }
        }

        if (closestVirion && closestDist < 300) {
          // Steer towards target virion
          const dx = closestVirion.x - ab.x;
          const dy = closestVirion.y - ab.y;
          ab.vx += (dx / closestDist) * 350 * effectiveDt;
          ab.vy += (dy / closestDist) * 350 * effectiveDt;

          // Check lock-on collision
          if (closestDist < 16) {
            ab.isAttached = true;
            ab.targetVirionId = closestVirion.id;
            closestVirion.antibodiesAttached++;
            if (closestVirion.antibodiesAttached >= 2) {
              closestVirion.isNeutralized = true;
              this.state.totalVirusesNeutralized++;
            }
          }
        }

        ab.x += ab.vx * effectiveDt;
        ab.y += ab.vy * effectiveDt;
        ab.vx *= 0.96;
        ab.vy *= 0.96;
      } else {
        // Locked onto virion: follow it
        const attachedVirion = this.state.virionsExtracellular.find(v => v.id === ab.targetVirionId);
        if (attachedVirion) {
          ab.x = attachedVirion.x;
          ab.y = attachedVirion.y;
        } else {
          ab.life = 0; // Target disappeared
        }
      }
    }

    // 5. Update Phagocytic Macrophages
    for (const macro of this.state.macrophages) {
      // Dynamic pseudopodia tentacle animation
      const time = Date.now() * 0.003;
      for (let i = 0; i < macro.pseudopodiaNodes.length; i++) {
        const pNode = macro.pseudopodiaNodes[i];
        pNode.length = 32 + Math.sin(time + i * 1.5) * 8 + Math.cos(time * 0.7 + i) * 6;
        pNode.x = Math.cos(pNode.angle) * pNode.length;
        pNode.y = Math.sin(pNode.angle) * pNode.length;
      }

      // Seek antibody-tagged or nearest virion
      let target: Virion | null = null;
      let minTargetDist = Infinity;

      for (const v of this.state.virionsExtracellular) {
        if (!v.isEngulfed) {
          const dist = Math.hypot(v.x - macro.x, v.y - macro.y);
          // Prefer neutralized / antibody-tagged virions (opsonization)
          const priorityWeight = v.isNeutralized ? 0.35 : 1.0;
          const effectiveDist = dist * priorityWeight;

          if (effectiveDist < minTargetDist) {
            minTargetDist = effectiveDist;
            target = v;
          }
        }
      }

      if (target) {
        const dx = target.x - macro.x;
        const dy = target.y - macro.y;
        const actualDist = Math.hypot(dx, dy) || 1;

        // Crawl towards antigen with amoeboid locomotion
        macro.vx = (dx / actualDist) * 45;
        macro.vy = (dy / actualDist) * 45;

        // Phagocytosis trigger: engulf target
        if (actualDist < macro.radius + target.radius) {
          target.isEngulfed = true;
          macro.engulfedCount++;
          this.state.totalVirusesEngulfed++;
          virionsEngulfedCount++;
        }
      } else {
        // Patrol around extracellular space
        macro.vx *= 0.95;
        macro.vy *= 0.95;
      }

      macro.x += macro.vx * effectiveDt;
      macro.y += macro.vy * effectiveDt;
    }

    // Cleanup engulfed virions and docked empty shells
    this.state.virionsExtracellular = this.state.virionsExtracellular.filter(
      v => !v.isEngulfed && !(v.isInjected && v.opacity <= 0)
    );

    return {
      didLysisOccur,
      virionsInjectedCount,
      virionsEngulfedCount,
      newAntibodiesSpawned
    };
  }

  public boostAntibodyProduction(amount: number = 2.0): void {
    this.state.bCellProductionRate = Math.min(10.0, this.state.bCellProductionRate + amount);
  }

  public clearExtracellularDebris(): void {
    for (const v of this.state.virionsExtracellular) {
      v.isNeutralized = true;
      v.antibodiesAttached = Math.max(v.antibodiesAttached, 3);
    }
    this.state.totalVirusesEngulfed += Math.min(5, this.state.virionsExtracellular.length);
    this.state.virionsExtracellular = this.state.virionsExtracellular.slice(5);
  }

  /**
   * Initializes an organic 12-20 cell micro-tissue with gap-junction spring links
   * and sentinel Macrophages + Cytotoxic T-Cells.
   */
  public initTissueCluster(cellCount: number = 16): void {
    const cells: TissueCell[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < cellCount; i++) {
      const r = i === 0 ? 0 : 72 * Math.sqrt(i / cellCount) * 2.15;
      const theta = i * goldenAngle;
      const zJitter = (Math.sin(i * 1.7) * 24);
      cells.push({
        id: this.nextId('tcell'),
        x: Math.cos(theta) * r,
        y: Math.sin(theta) * r,
        z: zJitter,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: 34 + (i % 3) * 3,
        health: 100,
        viralLoad: 0,
        interferonLevel: 0,
        status: 'healthy',
        isCleared: false,
        cytokineCooldown: 0
      });
    }

    // Build gap-junction spring links between nearby neighbor cells
    const links: Array<[number, number, number]> = [];
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        const dist = Math.hypot(
          cells[j].x - cells[i].x,
          cells[j].y - cells[i].y,
          cells[j].z - cells[i].z
        );
        if (dist < 125) {
          links.push([i, j, Math.max(82, dist)]);
        }
      }
    }

    this.tissueState = {
      cells,
      links,
      cytokineSignals: [],
      defenders: [],
      virions: [],
      healthyCount: cellCount,
      infectedCount: 0,
      clearedCount: 0,
      activeMacrophages: 0,
      tissueIntegrity: 100,
      interferonTimer: 0
    };

    this.deployTissueMacrophages(3);
  }

  public resetTissue(): void {
    this.initTissueCluster(16);
  }

  public deployTissueMacrophages(count: number = 2): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 210 + Math.random() * 50;
      const role: 'macrophage' | 't_cell' = i % 3 === 2 ? 't_cell' : 'macrophage';
      this.tissueState.defenders.push({
        id: this.nextId(role === 'macrophage' ? 'tmacro' : 'ttcell'),
        role,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        z: (Math.random() - 0.5) * 40,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: role === 'macrophage' ? 22 : 14,
        engulfedCount: 0,
        lungePhase: Math.random() * Math.PI * 2
      });
    }
    this.tissueState.activeMacrophages = this.tissueState.defenders.length;
  }

  public triggerInterferonWave(): void {
    this.tissueState.interferonTimer = 8.0;
    for (const cell of this.tissueState.cells) {
      if (!cell.isCleared) {
        cell.interferonLevel = 1.0;
      }
    }
    this.tissueState.cytokineSignals.push({
      id: this.nextId('ifn'),
      originX: 0,
      originY: 0,
      originZ: 0,
      radius: 15,
      maxRadius: 320,
      intensity: 1.0,
      kind: 'interferon'
    });
  }

  public dropPathogenOutbreak(regionX?: number, regionY?: number, count: number = 12): void {
    const cx = regionX ?? (Math.random() - 0.5) * 160;
    const cy = regionY ?? (Math.random() - 0.5) * 140;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 48;
      this.tissueState.virions.push({
        id: this.nextId('tvir'),
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
        z: (Math.random() - 0.5) * 35,
        vx: (Math.random() - 0.5) * 35,
        vy: (Math.random() - 0.5) * 35,
        vz: (Math.random() - 0.5) * 15,
        isEngulfed: false
      });
    }
  }

  /**
   * Advances Multi-Cell Tissue Ecology, Paracrine Cytokine Signaling,
   * and Autonomous Macrophage/T-Cell Chemotaxis AI.
   */
  public updateTissueSwarm(
    dt: number,
    oxygenLevel: number = 85,
    speedMultiplier: number = 1.0
  ): { engulfedCount: number; clearedCellsCount: number } {
    const effectiveDt = dt * speedMultiplier;
    let engulfedCount = 0;
    let clearedCellsCount = 0;

    // 1. Soft-body spring spacing for living cells
    CellPhysicsEngine.stepTissueCluster(this.tissueState.cells, this.tissueState.links, effectiveDt);

    if (this.tissueState.interferonTimer > 0) {
      this.tissueState.interferonTimer = Math.max(0, this.tissueState.interferonTimer - effectiveDt);
    }

    const isHypoxic = oxygenLevel < 35;

    // 2. Update tissue cells: viral replication, hypoxic stress, paracrine cytokine emission
    for (const cell of this.tissueState.cells) {
      if (cell.isCleared) continue;

      cell.interferonLevel = Math.max(0, cell.interferonLevel - effectiveDt * 0.08);
      cell.cytokineCooldown = Math.max(0, cell.cytokineCooldown - effectiveDt);

      const interferonDamp = 1.0 - cell.interferonLevel * 0.72;

      if (cell.viralLoad > 0) {
        cell.viralLoad = Math.min(100, cell.viralLoad + effectiveDt * 5.2 * interferonDamp);
        cell.health = Math.max(0, cell.health - effectiveDt * (cell.viralLoad * 0.085));
      } else if (isHypoxic) {
        cell.health = Math.max(15, cell.health - effectiveDt * 2.2);
      } else {
        cell.health = Math.min(100, cell.health + effectiveDt * 1.4);
      }

      if (cell.viralLoad >= 60 || cell.health <= 25) {
        cell.status = 'critical';
      } else if (cell.viralLoad > 3) {
        cell.status = 'infected';
      } else {
        cell.status = 'healthy';
      }

      // Emit paracrine cytokine distress rings when infected or hypoxic
      if ((cell.viralLoad > 8 || isHypoxic) && cell.cytokineCooldown <= 0) {
        cell.cytokineCooldown = cell.status === 'critical' ? 1.4 : 2.5;
        this.tissueState.cytokineSignals.push({
          id: this.nextId('cyto'),
          originX: cell.x,
          originY: cell.y,
          originZ: cell.z,
          radius: cell.radius * 0.8,
          maxRadius: 195,
          intensity: cell.status === 'critical' ? 1.0 : 0.65,
          kind: 'distress'
        });

        // Paracrine alert boosts neighbor interferon slightly
        for (const other of this.tissueState.cells) {
          if (other.id !== cell.id && !other.isCleared) {
            const d = Math.hypot(other.x - cell.x, other.y - cell.y, other.z - cell.z);
            if (d < 130) {
              other.interferonLevel = Math.min(0.6, other.interferonLevel + 0.12);
            }
          }
        }
      }

      // Lysis burst if cell dies from unchecked viral load
      if (cell.health <= 0 && !cell.isCleared) {
        cell.isCleared = true;
        cell.status = 'cleared';
        clearedCellsCount++;
        this.dropPathogenOutbreak(cell.x, cell.y, 6);
      }
    }

    // 3. Expand & fade cytokine wave rings
    for (let i = this.tissueState.cytokineSignals.length - 1; i >= 0; i--) {
      const sig = this.tissueState.cytokineSignals[i];
      sig.radius += effectiveDt * (sig.kind === 'interferon' ? 160 : 95);
      sig.intensity = Math.max(0, 1 - sig.radius / sig.maxRadius);
      if (sig.radius >= sig.maxRadius) {
        this.tissueState.cytokineSignals.splice(i, 1);
      }
    }

    // 4. Extracellular virion chemotaxis toward nearest living cell
    for (const v of this.tissueState.virions) {
      if (v.isEngulfed) continue;

      let targetCell: TissueCell | null = null;
      let minDist = Infinity;
      for (const cell of this.tissueState.cells) {
        if (cell.isCleared) continue;
        const d = Math.hypot(cell.x - v.x, cell.y - v.y, cell.z - v.z);
        if (d < minDist) {
          minDist = d;
          targetCell = cell;
        }
      }

      if (targetCell) {
        const dx = targetCell.x - v.x;
        const dy = targetCell.y - v.y;
        const dz = targetCell.z - v.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        v.vx += (dx / d) * 32 * effectiveDt;
        v.vy += (dy / d) * 32 * effectiveDt;
        v.vz += (dz / d) * 20 * effectiveDt;

        if (d < targetCell.radius + 4) {
          v.isEngulfed = true;
          const resistance = 1.0 - targetCell.interferonLevel * 0.65;
          targetCell.viralLoad = Math.min(100, targetCell.viralLoad + 14 * resistance);
        }
      }

      v.vx *= 0.97;
      v.vy *= 0.97;
      v.vz *= 0.97;
      v.x += v.vx * effectiveDt;
      v.y += v.vy * effectiveDt;
      v.z += v.vz * effectiveDt;
    }

    // 5. Autonomous Macrophage & Cytotoxic T-Cell Chemotaxis AI
    const speedBoost = this.tissueState.interferonTimer > 0 ? 1.4 : 1.0;
    for (const def of this.tissueState.defenders) {
      def.lungePhase += effectiveDt * 5.0;

      // Priority 1: nearest extracellular virion
      let targetX = 0;
      let targetY = 0;
      let targetZ = 0;
      let hasTarget = false;
      let bestScore = Infinity;
      let targetVirion: TissueVirion | null = null;
      let targetCriticalCell: TissueCell | null = null;

      for (const v of this.tissueState.virions) {
        if (v.isEngulfed) continue;
        const d = Math.hypot(v.x - def.x, v.y - def.y, v.z - def.z);
        if (d < bestScore) {
          bestScore = d;
          targetX = v.x;
          targetY = v.y;
          targetZ = v.z;
          targetVirion = v;
          targetCriticalCell = null;
          hasTarget = true;
        }
      }

      // Priority 2: cytokine distress gradient / critical infected cell
      if (!targetVirion || def.role === 't_cell') {
        for (const cell of this.tissueState.cells) {
          if (cell.isCleared) continue;
          if (cell.status === 'critical' || (def.role === 't_cell' && cell.status === 'infected')) {
            const d = Math.hypot(cell.x - def.x, cell.y - def.y, cell.z - def.z);
            const weighted = d * (cell.status === 'critical' ? 0.65 : 1.1);
            if (weighted < bestScore) {
              bestScore = weighted;
              targetX = cell.x;
              targetY = cell.y;
              targetZ = cell.z;
              targetCriticalCell = cell;
              targetVirion = null;
              hasTarget = true;
            }
          }
        }
      }

      if (hasTarget) {
        const dx = targetX - def.x;
        const dy = targetY - def.y;
        const dz = targetZ - def.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        const maxSpeed = (def.role === 't_cell' ? 92 : 68) * speedBoost;
        def.vx = (dx / d) * maxSpeed;
        def.vy = (dy / d) * maxSpeed;
        def.vz = (dz / d) * maxSpeed * 0.7;

        // Phagocytosis of extracellular virion
        if (targetVirion && d < def.radius + 10) {
          targetVirion.isEngulfed = true;
          def.engulfedCount++;
          engulfedCount++;
        }

        // Cytotoxic clearance / macrophage debridement of critical cell
        if (targetCriticalCell && d < def.radius + targetCriticalCell.radius + 6) {
          if (def.role === 't_cell') {
            // T-Cell induces clean apoptosis on critical cell to halt spread
            targetCriticalCell.isCleared = true;
            targetCriticalCell.status = 'cleared';
            targetCriticalCell.viralLoad = 0;
            clearedCellsCount++;
            def.engulfedCount++;
          } else {
            // Macrophage scrubs viral load from infected cell
            targetCriticalCell.viralLoad = Math.max(0, targetCriticalCell.viralLoad - 32 * effectiveDt);
            targetCriticalCell.health = Math.min(100, targetCriticalCell.health + 8 * effectiveDt);
          }
        }
      } else {
        // Gentle orbital patrol around tissue cluster
        const patrolAngle = Math.atan2(def.y, def.x) + effectiveDt * 0.6;
        const patrolR = 135;
        def.vx = (Math.cos(patrolAngle) * patrolR - def.x) * 0.8;
        def.vy = (Math.sin(patrolAngle) * patrolR - def.y) * 0.8;
        def.vz = -def.z * 0.5;
      }

      def.x += def.vx * effectiveDt;
      def.y += def.vy * effectiveDt;
      def.z += def.vz * effectiveDt;
    }

    this.tissueState.virions = this.tissueState.virions.filter(v => !v.isEngulfed);

    // 6. Recompute tissue summary metrics
    let healthy = 0;
    let infected = 0;
    let cleared = 0;
    let healthSum = 0;
    for (const c of this.tissueState.cells) {
      if (c.isCleared) {
        cleared++;
      } else if (c.status === 'infected' || c.status === 'critical') {
        infected++;
        healthSum += c.health;
      } else {
        healthy++;
        healthSum += c.health;
      }
    }

    const total = Math.max(1, this.tissueState.cells.length);
    this.tissueState.healthyCount = healthy;
    this.tissueState.infectedCount = infected;
    this.tissueState.clearedCount = cleared;
    this.tissueState.activeMacrophages = this.tissueState.defenders.length;
    this.tissueState.tissueIntegrity = Math.round(healthSum / total);

    return { engulfedCount, clearedCellsCount };
  }
}
