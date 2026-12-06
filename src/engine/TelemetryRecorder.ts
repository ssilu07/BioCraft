/**
 * TelemetryRecorder.ts
 * Real-Time Ring-Buffer Telemetry Recorder & Event Marker Log:
 * - Samples vitals every 500ms (retaining last 240 samples / 120 seconds)
 * - Records biological event markers (Mitosis, CRISPR Cut, Virus Spawn, Acidosis Alert, Cell Burst, etc.)
 * - Exports raw time-series data as CSV
 */

import { MetabolicState } from './MetabolicSimulator';

export type TelemetryEventType =
  | 'Glucose Drop'
  | 'CRISPR Cut'
  | 'Virus Spawn'
  | 'Mitosis'
  | 'Acidosis Alert'
  | 'Cell Burst'
  | 'Apoptosis';

export interface TelemetrySample {
  t: number; // elapsed experiment seconds
  atp: number;
  intracellularPh: number;
  oxygen: number;
  glucose: number;
  temperature: number;
  osmoticPressure: number;
  viralLoad: number;
}

export interface TelemetryEventMarker {
  id: string;
  t: number;
  type: TelemetryEventType;
  label: string;
  color: string;
}

const EVENT_COLORS: Record<TelemetryEventType, string> = {
  'Glucose Drop': '#06b6d4',
  'CRISPR Cut': '#a855f7',
  'Virus Spawn': '#ef4444',
  Mitosis: '#84cc16',
  'Acidosis Alert': '#f59e0b',
  'Cell Burst': '#dc2626',
  Apoptosis: '#c084fc',
};

export class TelemetryRecorder {
  public samples: TelemetrySample[] = [];
  public events: TelemetryEventMarker[] = [];
  private maxSamples: number = 240; // 120s at 500ms
  private elapsedSec: number = 0;
  private accumulatorSec: number = 0;
  private eventCounter: number = 0;
  private lastAcidosisAlertT: number = -10;

  public reset(): void {
    this.samples = [];
    this.events = [];
    this.elapsedSec = 0;
    this.accumulatorSec = 0;
    this.lastAcidosisAlertT = -10;
  }

  public recordStep(dt: number, metabolic: MetabolicState, viralLoad: number): void {
    this.elapsedSec += dt;
    this.accumulatorSec += dt;

    // Auto-detect Acidosis Alert (debounced every 6s)
    if (metabolic.intracellularPh < 7.12 && this.elapsedSec - this.lastAcidosisAlertT >= 6) {
      this.lastAcidosisAlertT = this.elapsedSec;
      this.addEvent('Acidosis Alert', `pH dropped to ${metabolic.intracellularPh.toFixed(2)}`);
    }

    if (this.accumulatorSec >= 0.5) {
      this.accumulatorSec -= 0.5;
      this.samples.push({
        t: Number(this.elapsedSec.toFixed(2)),
        atp: Number(metabolic.atp.toFixed(2)),
        intracellularPh: Number(metabolic.intracellularPh.toFixed(3)),
        oxygen: Number(metabolic.oxygen.toFixed(2)),
        glucose: Number(metabolic.glucose.toFixed(2)),
        temperature: Number(metabolic.temperature.toFixed(2)),
        osmoticPressure: Number(metabolic.osmoticPressure.toFixed(1)),
        viralLoad: Number(viralLoad.toFixed(2)),
      });

      if (this.samples.length > this.maxSamples) {
        this.samples.shift();
      }

      // Prune events older than oldest retained sample
      if (this.samples.length > 0) {
        const minT = this.samples[0].t;
        this.events = this.events.filter((e) => e.t >= minT);
      }
    }
  }

  public addEvent(type: TelemetryEventType, label?: string): void {
    this.events.push({
      id: `evt_${++this.eventCounter}`,
      t: Number(this.elapsedSec.toFixed(2)),
      type,
      label: label || type,
      color: EVENT_COLORS[type],
    });
  }

  public exportCsv(): boolean {
    if (this.samples.length === 0) return false;

    const header = [
      'time_s',
      'atp',
      'intracellular_ph',
      'oxygen_pct',
      'glucose_mg_dl',
      'temperature_c',
      'osmotic_mosm',
      'viral_load',
      'events',
    ].join(',');

    const rows = this.samples.map((s) => {
      const nearEvents = this.events
        .filter((e) => Math.abs(e.t - s.t) < 0.3)
        .map((e) => `${e.type}: ${e.label}`)
        .join(' | ')
        .replace(/"/g, '""');
      return [
        s.t,
        s.atp,
        s.intracellularPh,
        s.oxygen,
        s.glucose,
        s.temperature,
        s.osmoticPressure,
        s.viralLoad,
        `"${nearEvents}"`,
      ].join(',');
    });

    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `biocraft-telemetry-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  }
}
