import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Feature, Geometry } from 'geojson';
import { geoContains } from 'd3-geo';
import type { MapSnapshotMeta } from '../types/history';

export interface PolityFeatureProps {
  n: string;
  s?: string;
  p?: string;
}

export type PolityFeature = Feature<Geometry, PolityFeatureProps>;
export type PolityFeatureCollection = FeatureCollection<Geometry, PolityFeatureProps>;

interface ManifestJson {
  snapshots: MapSnapshotMeta[];
}

let manifestPromise: Promise<MapSnapshotMeta[]> | null = null;
let landPromise: Promise<FeatureCollection> | null = null;
const snapshotCache = new Map<string, PolityFeatureCollection>();
const inflightMap = new Map<string, Promise<PolityFeatureCollection>>();

const BASE_PATH = './maps/';

export async function loadManifest(): Promise<MapSnapshotMeta[]> {
  if (!manifestPromise) {
    manifestPromise = fetch(`${BASE_PATH}manifest.json`)
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load map manifest');
        return r.json() as Promise<ManifestJson>;
      })
      .then((d) => d.snapshots.sort((a, b) => a.year - b.year));
  }
  return manifestPromise;
}

export async function loadBaseLand(): Promise<FeatureCollection> {
  if (!landPromise) {
    landPromise = fetch(`${BASE_PATH}land-50m.json`)
      .then((r) => r.json() as Promise<Topology<{ land: GeometryCollection }>>)
      .then((topo) => {
        const res = feature(topo, topo.objects.land);
        if (res.type === 'FeatureCollection') return res as FeatureCollection;
        return { type: 'FeatureCollection', features: [res as unknown as Feature] };
      });
  }
  return landPromise;
}

/**
 * Finds the best historical border snapshot matching a given year.
 */
export function pickSnapshotForYear(snapshots: MapSnapshotMeta[], year: number): MapSnapshotMeta | null {
  if (!snapshots.length) return null;
  let chosen = snapshots[0];
  for (const s of snapshots) {
    if (s.year <= year) {
      chosen = s;
    } else {
      break;
    }
  }
  return chosen;
}

export async function loadSnapshot(meta: MapSnapshotMeta): Promise<PolityFeatureCollection> {
  const cached = snapshotCache.get(meta.file);
  if (cached) return cached;

  const existing = inflightMap.get(meta.file);
  if (existing) return existing;

  const p = fetch(`${BASE_PATH}${meta.file}`)
    .then((r) => {
      if (!r.ok) throw new Error(`Failed to fetch ${meta.file}`);
      return r.json() as Promise<Topology<{ polities: GeometryCollection<PolityFeatureProps> }>>;
    })
    .then((topo) => {
      const fc = feature(topo, topo.objects.polities) as unknown as PolityFeatureCollection;
      snapshotCache.set(meta.file, fc);
      inflightMap.delete(meta.file);
      return fc;
    })
    .catch((err) => {
      inflightMap.delete(meta.file);
      throw err;
    });

  inflightMap.set(meta.file, p);
  return p;
}

export function prefetchAdjacentSnapshots(snapshots: MapSnapshotMeta[], currentMeta: MapSnapshotMeta): void {
  const idx = snapshots.findIndex((s) => s.file === currentMeta.file);
  if (idx < 0) return;
  const neighbors = [snapshots[idx + 1], snapshots[idx + 2], snapshots[idx - 1]].filter(Boolean);
  for (const n of neighbors) {
    if (!snapshotCache.has(n.file) && !inflightMap.has(n.file)) {
      loadSnapshot(n).catch(() => {});
    }
  }
}

/**
 * Finds which historical polity polygon contains [lng, lat].
 * Prefers smaller / more specific polygons if nested (e.g., vassal inside larger region).
 */
export function findPolityAtPoint(
  fc: PolityFeatureCollection | null,
  lng: number,
  lat: number
): PolityFeature | null {
  if (!fc) return null;
  const matches: PolityFeature[] = [];
  for (const f of fc.features) {
    try {
      if (geoContains(f, [lng, lat])) {
        matches.push(f);
      }
    } catch {
      // Ignore degenerate polygons
    }
  }
  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];

  // Prefer named polity over generic hunter-gatherer labels if overlapping
  const specific = matches.find((m) => {
    const n = (m.properties?.n || '').toLowerCase();
    return !n.includes('hunter') && !n.includes('gatherer') && !n.includes('nomad');
  });
  return specific || matches[0];
}
