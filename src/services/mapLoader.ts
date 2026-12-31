import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Feature, Geometry, Position } from 'geojson';
import { geoContains, geoArea, geoBounds } from 'd3-geo';
import type { MapSnapshotMeta } from '../types/history';

export interface PolityFeatureProps {
  n: string;
  s?: string;
  p?: string;
  /** Priority flag (1 = authoritative Korean peninsula layer) */
  k?: number;
}

export type PolityFeature = Feature<Geometry, PolityFeatureProps>;
export type PolityFeatureCollection = FeatureCollection<Geometry, PolityFeatureProps>;

interface ManifestJson {
  snapshots: MapSnapshotMeta[];
}

let manifestPromise: Promise<MapSnapshotMeta[]> | null = null;
let land50Promise: Promise<FeatureCollection> | null = null;
let land10Promise: Promise<FeatureCollection> | null = null;
const snapshotCache = new Map<string, PolityFeatureCollection>();
const inflightMap = new Map<string, Promise<PolityFeatureCollection>>();

const BASE_PATH = './maps/';

/**
 * Bulletproof spherical winding guard for d3-geo:
 * Guarantees NO polygon ring ever exceeds a hemisphere (> 2*PI steradians),
 * completely eliminating globe-wrapping / ocean-flooding artifacts!
 */
function rewindRing(ring: Position[], isHole: boolean): Position[] {
  if (!Array.isArray(ring) || ring.length < 4) return ring;
  const area = geoArea({ type: 'Polygon', coordinates: [ring] });
  const needsFlip = isHole ? area < 2 * Math.PI : area > 2 * Math.PI;
  return needsFlip ? [...ring].reverse() : ring;
}

function fixFeatureWinding(feat: PolityFeature): PolityFeature | null {
  const g = feat.geometry;
  if (!g) return null;
  if (g.type === 'Polygon') {
    const coords = g.coordinates.map((ring, idx) => rewindRing(ring, idx > 0));
    const fixed: Geometry = { type: 'Polygon', coordinates: coords };
    if (geoArea(fixed) > 2 * Math.PI) {
      fixed.coordinates = coords.map((r) => [...r].reverse());
    }
    if (geoArea(fixed) > 2 * Math.PI) return null;
    return { ...feat, geometry: fixed };
  }
  if (g.type === 'MultiPolygon') {
    const polys = g.coordinates
      .map((polyCoords) => {
        const coords = polyCoords.map((ring, idx) => rewindRing(ring, idx > 0));
        if (geoArea({ type: 'Polygon', coordinates: coords }) > 2 * Math.PI) {
          return coords.map((r) => [...r].reverse());
        }
        return coords;
      })
      .filter((polyCoords) => geoArea({ type: 'Polygon', coordinates: polyCoords }) <= 2 * Math.PI);

    if (polys.length === 0) return null;
    return { ...feat, geometry: { type: 'MultiPolygon', coordinates: polys } };
  }
  return feat;
}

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
  if (!land50Promise) {
    land50Promise = fetch(`${BASE_PATH}land-50m.json`)
      .then((r) => r.json() as Promise<Topology<{ land: GeometryCollection }>>)
      .then((topo) => {
        const res = feature(topo, topo.objects.land);
        if (res.type === 'FeatureCollection') return res as FeatureCollection;
        return { type: 'FeatureCollection', features: [res as unknown as Feature] };
      });
  }
  return land50Promise;
}

/**
 * Loads ultra-high-resolution 1:10m Natural Earth landmasses on demand when user zooms in!
 */
export async function loadHighResLand(): Promise<FeatureCollection> {
  if (!land10Promise) {
    land10Promise = fetch(`${BASE_PATH}land-10m.json`)
      .then((r) => r.json() as Promise<Topology<{ land: GeometryCollection }>>)
      .then((topo) => {
        const res = feature(topo, topo.objects.land);
        if (res.type === 'FeatureCollection') return res as FeatureCollection;
        return { type: 'FeatureCollection', features: [res as unknown as Feature] };
      });
  }
  return land10Promise;
}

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
      const rawFc = feature(topo, topo.objects.polities) as unknown as PolityFeatureCollection;
      const fixedFeatures: PolityFeature[] = [];
      for (const f of rawFc.features) {
        const fixed = fixFeatureWinding(f);
        if (fixed) fixedFeatures.push(fixed);
      }
      // Sort so priority Korean layers (k:1) always render cleanly ON TOP
      fixedFeatures.sort((a, b) => (a.properties?.k || 0) - (b.properties?.k || 0));

      const fc: PolityFeatureCollection = {
        type: 'FeatureCollection',
        features: fixedFeatures,
      };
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

const boundsCache = new WeakMap<PolityFeature, [[number, number], [number, number]]>();

// 마우스가 움직일 때마다 모든 나라의 꼭짓점을 검사하면 0.2초씩 멈춘다. 사각 범위로 먼저 거른다
function mayContain(f: PolityFeature, lng: number, lat: number): boolean {
  let b = boundsCache.get(f);
  if (!b) {
    b = geoBounds(f);
    boundsCache.set(f, b);
  }
  const [[west, south], [east, north]] = b;
  const x = ((((lng + 180) % 360) + 360) % 360) - 180;
  if (lat < south - 0.01 || lat > north + 0.01) return false;
  // 날짜변경선을 넘는 나라는 서쪽 끝이 동쪽 끝보다 크다
  return west <= east ? x >= west - 0.01 && x <= east + 0.01 : x >= west - 0.01 || x <= east + 0.01;
}

/**
 * Finds which historical polity polygon contains [lng, lat].
 * If exact point misses slightly along a coastline/island, probes 8 nearby offsets (~0.35 deg)
 * so clicking any visible territory reliably selects that country!
 */
export function findPolityAtPoint(
  fc: PolityFeatureCollection | null,
  lng: number,
  lat: number
): PolityFeature | null {
  if (!fc) return null;

  const queryPoint = (qLng: number, qLat: number): PolityFeature | null => {
    const matches: PolityFeature[] = [];
    for (const f of fc.features) {
      try {
        if (mayContain(f, qLng, qLat) && geoContains(f, [qLng, qLat])) {
          matches.push(f);
        }
      } catch {
        // Ignore degenerate polygons
      }
    }
    if (matches.length === 0) return null;
    if (matches.length === 1) return matches[0];

    // Prefer priority Korean layer (k:1) first!
    const priority = matches.find((m) => m.properties?.k === 1);
    if (priority) return priority;

    // Prefer smaller / more specific state over huge overlapping continental wrapper
    const specific = matches
      .filter((m) => {
        const n = (m.properties?.n || '').toLowerCase();
        return !n.includes('hunter') && !n.includes('gatherer') && !n.includes('nomad');
      })
      .sort((a, b) => geoArea(a) - geoArea(b));
    return specific[0] || matches[0];
  };

  const exact = queryPoint(lng, lat);
  if (exact) return exact;

  // Gentle coastal tolerance probe (~0.25 deg) so clicking coastlines/islands always registers
  const offsets: [number, number][] = [
    [0.25, 0],
    [-0.25, 0],
    [0, 0.25],
    [0, -0.25],
    [0.2, 0.2],
    [-0.2, -0.2],
    [0.2, -0.2],
    [-0.2, 0.2],
  ];
  for (const [dx, dy] of offsets) {
    const near = queryPoint(lng + dx, lat + dy);
    if (near) return near;
  }

  return null;
}
