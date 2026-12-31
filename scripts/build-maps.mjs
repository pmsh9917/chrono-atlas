import fs from 'node:fs/promises';
import path from 'node:path';
import { topology } from 'topojson-server';
import { presimplify, simplify, quantile } from 'topojson-simplify';
import { quantize } from 'topojson-client';

const SNAPSHOTS = [
  { year: -10000, file: 'world_bc10000.geojson' },
  { year: -5000, file: 'world_bc5000.geojson' },
  { year: -3000, file: 'world_bc3000.geojson' },
  { year: -2000, file: 'world_bc2000.geojson' },
  { year: -1500, file: 'world_bc1500.geojson' },
  { year: -1000, file: 'world_bc1000.geojson' },
  { year: -700, file: 'world_bc700.geojson' },
  { year: -500, file: 'world_bc500.geojson' },
  { year: -400, file: 'world_bc400.geojson' },
  { year: -323, file: 'world_bc323.geojson' },
  { year: -300, file: 'world_bc300.geojson' },
  { year: -200, file: 'world_bc200.geojson' },
  { year: -100, file: 'world_bc100.geojson' },
  { year: -1, file: 'world_bc1.geojson' },
  { year: 100, file: 'world_100.geojson' },
  { year: 200, file: 'world_200.geojson' },
  { year: 300, file: 'world_300.geojson' },
  { year: 400, file: 'world_400.geojson' },
  { year: 500, file: 'world_500.geojson' },
  { year: 600, file: 'world_600.geojson' },
  { year: 700, file: 'world_700.geojson' },
  { year: 800, file: 'world_800.geojson' },
  { year: 900, file: 'world_900.geojson' },
  { year: 1000, file: 'world_1000.geojson' },
  { year: 1100, file: 'world_1100.geojson' },
  { year: 1200, file: 'world_1200.geojson' },
  { year: 1279, file: 'world_1279.geojson' },
  { year: 1300, file: 'world_1300.geojson' },
  { year: 1400, file: 'world_1400.geojson' },
  { year: 1492, file: 'world_1492.geojson' },
  { year: 1500, file: 'world_1500.geojson' },
  { year: 1530, file: 'world_1530.geojson' },
  { year: 1600, file: 'world_1600.geojson' },
  { year: 1650, file: 'world_1650.geojson' },
  { year: 1700, file: 'world_1700.geojson' },
  { year: 1715, file: 'world_1715.geojson' },
  { year: 1783, file: 'world_1783.geojson' },
  { year: 1800, file: 'world_1800.geojson' },
  { year: 1815, file: 'world_1815.geojson' },
  { year: 1880, file: 'world_1880.geojson' },
  { year: 1900, file: 'world_1900.geojson' },
  { year: 1914, file: 'world_1914.geojson' },
  { year: 1920, file: 'world_1920.geojson' },
  { year: 1930, file: 'world_1930.geojson' },
  { year: 1938, file: 'world_1938.geojson' },
  { year: 1945, file: 'world_1945.geojson' },
  { year: 1960, file: 'world_1960.geojson' },
  { year: 1994, file: 'world_1994.geojson' },
  { year: 2000, file: 'world_2000.geojson' },
  { year: 2010, file: 'world_2010.geojson' },
];

const OUT_DIR = path.resolve('public/maps');
const BASE_URL = 'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/';

const allNames = new Map();

async function processSnapshot(snap) {
  const outFile = `y_${snap.year < 0 ? 'bc' + Math.abs(snap.year) : snap.year}.topo.json`;
  const outPath = path.join(OUT_DIR, outFile);

  const res = await fetch(BASE_URL + snap.file, {
    headers: { 'User-Agent': 'chrono-atlas-builder' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${snap.file}: ${res.status}`);
  }
  const geo = await res.json();

  const cleanedFeatures = [];
  for (const f of geo.features || []) {
    if (!f || !f.geometry) continue;
    const gtype = f.geometry.type;
    if (gtype !== 'Polygon' && gtype !== 'MultiPolygon') continue;
    const props = f.properties || {};
    const name = String(props.NAME || props.ABBREVN || '').trim();
    const subjectTo = String(props.SUBJECTO || '').trim();
    const partOf = String(props.PARTOF || '').trim();
    if (!name && !subjectTo && !partOf) continue;

    const displayName = name || subjectTo || partOf;
    allNames.set(displayName, (allNames.get(displayName) || 0) + 1);

    cleanedFeatures.push({
      type: 'Feature',
      properties: {
        n: displayName,
        ...(subjectTo && subjectTo !== displayName ? { s: subjectTo } : {}),
        ...(partOf && partOf !== displayName ? { p: partOf } : {}),
      },
      geometry: f.geometry,
    });
  }

  const cleanedGeo = { type: 'FeatureCollection', features: cleanedFeatures };
  let topo = topology({ polities: cleanedGeo });
  topo = presimplify(topo);
  // Keep good detail for regional zooms while cutting file size drastically
  const minWeight = quantile(topo, 0.08);
  topo = simplify(topo, minWeight);
  topo = quantize(topo, 1e4);

  const jsonStr = JSON.stringify(topo);
  await fs.writeFile(outPath, jsonStr, 'utf8');
  return {
    year: snap.year,
    file: outFile,
    features: cleanedFeatures.length,
    sizeKB: Math.round(jsonStr.length / 1024),
  };
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  // Copy Natural Earth 50m land layer
  const landSrc = path.resolve('node_modules/world-atlas/land-50m.json');
  const landDest = path.join(OUT_DIR, 'land-50m.json');
  await fs.copyFile(landSrc, landDest);
  console.log('Copied land-50m.json');

  const results = [];
  const CONCURRENCY = 6;
  for (let i = 0; i < SNAPSHOTS.length; i += CONCURRENCY) {
    const batch = SNAPSHOTS.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(batch.map(processSnapshot));
    results.push(...batchResults);
    console.log(
      `Processed ${results.length}/${SNAPSHOTS.length}: ` +
        batchResults.map((r) => `${r.year}(${r.sizeKB}KB)`).join(', ')
    );
  }

  results.sort((a, b) => a.year - b.year);
  const manifest = {
    generatedAt: new Date().toISOString(),
    snapshots: results.map(({ year, file, features }) => ({ year, file, features })),
  };
  await fs.writeFile(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));

  const totalKB = results.reduce((sum, r) => sum + r.sizeKB, 0);
  console.log(`Done! ${results.length} snapshots, total ${(totalKB / 1024).toFixed(2)} MB.`);

  // Save top polity names for Korean translation mapping reference
  const topNames = [...allNames.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 300)
    .map(([name, count]) => `${name} (${count})`);
  await fs.writeFile(path.resolve('scripts/polity-names.txt'), topNames.join('\n'), 'utf8');
  console.log(`Saved top ${topNames.length} polity names to scripts/polity-names.txt`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
