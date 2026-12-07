import { create } from 'zustand';
import { useSyncExternalStore } from 'react';
import { onTerrainChange, terrainVersion } from '../../lib/terrain';
import type { Polity, SnapshotMeta } from '../../lib/borders';

interface MapState {
  borders: boolean;
  /** Tribal allotments of Israel, shown over the borders. */
  tribes: boolean;
  setTribes: (on: boolean) => void;
  /** Position on the border timeline, in snapshot indices; fractional while scrubbing. */
  pos: number;
  /** Where `pos` is gliding to, if anywhere. */
  goal: number | null;
  snapshots: SnapshotMeta[];
  polity: (Polity & { period: string }) | null;
  setBorders: (on: boolean) => void;
  setPos: (pos: number) => void;
  glideTo: (pos: number) => void;
  setSnapshots: (s: SnapshotMeta[]) => void;
  showPolity: (p: (Polity & { period: string }) | null) => void;
}

export const useMap = create<MapState>((set) => ({
  borders: false,
  tribes: false,
  setTribes: (tribes) => set({ tribes, polity: null }),
  pos: 9,
  goal: null,
  snapshots: [],
  polity: null,
  setBorders: (borders) => set({ borders, polity: null }),
  setPos: (pos) => set({ pos, goal: null }),
  glideTo: (goal) => set({ goal }),
  setSnapshots: (snapshots) => set({ snapshots }),
  showPolity: (polity) => set({ polity }),
}));

/** Re-renders when a finer terrain tier has loaded (heights change). */
export const useTerrainVersion = () => useSyncExternalStore(onTerrainChange, terrainVersion);
