import fs from 'node:fs/promises';
import path from 'node:path';
import { topology } from 'topojson-server';
import { feature as topoFeature } from 'topojson-client';
import { geoArea } from 'd3-geo';

// 원본에 없는 해(-2333, 676, 698, 936, 1368, 1910, 1992)는 가장 가까운 원본에 한반도 도형을 바꿔 넣어 만든다.
// 원본 간격이 100년이라 그대로 쓰면 AD 750년에 고구려·백제가, 950년에 신라·발해가 남기 때문이다.
const SNAPSHOTS = [
  { year: -10000, file: 'world_bc10000.geojson' },
  { year: -5000, file: 'world_bc5000.geojson' },
  { year: -3000, file: 'world_bc3000.geojson' },
  { year: -2333, file: 'world_bc3000.geojson' },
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
  { year: 676, file: 'world_600.geojson' },
  { year: 698, file: 'world_700.geojson' },
  { year: 800, file: 'world_800.geojson' },
  { year: 900, file: 'world_900.geojson' },
  { year: 936, file: 'world_900.geojson' },
  { year: 1000, file: 'world_1000.geojson' },
  { year: 1100, file: 'world_1100.geojson' },
  { year: 1200, file: 'world_1200.geojson' },
  { year: 1279, file: 'world_1279.geojson' },
  { year: 1300, file: 'world_1300.geojson' },
  { year: 1368, file: 'world_1400.geojson' },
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
  { year: 1910, file: 'world_1900.geojson' },
  { year: 1914, file: 'world_1914.geojson' },
  { year: 1920, file: 'world_1920.geojson' },
  { year: 1930, file: 'world_1930.geojson' },
  { year: 1938, file: 'world_1938.geojson' },
  { year: 1945, file: 'world_1945.geojson' },
  { year: 1960, file: 'world_1960.geojson' },
  { year: 1992, file: 'world_1994.geojson' },
  { year: 2000, file: 'world_2000.geojson' },
  { year: 2010, file: 'world_2010.geojson' },
];

const OUT_DIR = path.resolve('public/maps');
const BASE_URL = 'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/';

/**
 * Ensures spherical winding order for d3-geo so NO polygon ever wraps around the whole globe!
 * Exterior rings must have spherical area < 2*PI; holes must have complementary orientation.
 */
function rewindRing(ring, isHole) {
  if (!Array.isArray(ring) || ring.length < 4) return ring;
  const poly = { type: 'Polygon', coordinates: [ring] };
  const area = geoArea(poly);
  const needsFlip = isHole ? area < 2 * Math.PI : area > 2 * Math.PI;
  return needsFlip ? [...ring].reverse() : ring;
}

function fixPolygonCoords(coords) {
  return coords.map((ring, idx) => rewindRing(ring, idx > 0));
}

function fixGeometryWinding(geom) {
  if (!geom) return geom;
  if (geom.type === 'Polygon') {
    const fixed = { type: 'Polygon', coordinates: fixPolygonCoords(geom.coordinates) };
    // Double-check total area; if still > 2*PI, flip exterior
    if (geoArea(fixed) > 2 * Math.PI) {
      fixed.coordinates = fixed.coordinates.map((r) => [...r].reverse());
    }
    return fixed;
  }
  if (geom.type === 'MultiPolygon') {
    const fixedPolys = geom.coordinates.map((polyCoords) => {
      const fixedP = fixPolygonCoords(polyCoords);
      if (geoArea({ type: 'Polygon', coordinates: fixedP }) > 2 * Math.PI) {
        return fixedP.map((r) => [...r].reverse());
      }
      return fixedP;
    });
    return { type: 'MultiPolygon', coordinates: fixedPolys };
  }
  return geom;
}

/**
 * Extract ultra-crisp South Korea & North Korea geometries from world-atlas/countries-50m.json
 * (ISO numeric codes: South Korea = 410, North Korea = 408)
 */
async function loadCrispKoreaGeoms() {
  const raw = await fs.readFile(path.resolve('node_modules/world-atlas/countries-50m.json'), 'utf8');
  const topo = JSON.parse(raw);
  const fc = topoFeature(topo, topo.objects.countries);
  const south = fc.features.find((f) => String(f.id) === '410');
  const north = fc.features.find((f) => String(f.id) === '408');

  const toPolys = (g) => {
    if (!g) return [];
    if (g.type === 'Polygon') return [g.coordinates];
    if (g.type === 'MultiPolygon') return g.coordinates;
    return [];
  };

  const unifiedMultiPolygon = fixGeometryWinding({
    type: 'MultiPolygon',
    coordinates: [...toPolys(north?.geometry), ...toPolys(south?.geometry)],
  });

  return {
    unified: unifiedMultiPolygon,
    south: south ? fixGeometryWinding(south.geometry) : null,
    north: north ? fixGeometryWinding(north.geometry) : null,
  };
}

let koreaGeoms = null;
let borrowed = null;

const sourceCache = new Map();

// 같은 원본을 여러 해가 쓰므로 한 번만 받는다
function fetchSource(file) {
  if (!sourceCache.has(file)) {
    sourceCache.set(
      file,
      fetch(BASE_URL + file, { headers: { 'User-Agent': 'chrono-atlas-builder' } }).then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch ${file}: ${res.status}`);
        return res.json();
      })
    );
  }
  return sourceCache.get(file);
}

async function borrowGeometry(file, name) {
  const geo = await fetchSource(file);
  const found = geo.features.find((f) => f.geometry && f.properties?.NAME === name);
  if (!found) throw new Error(`${file} has no "${name}"`);
  return fixGeometryWinding(found.geometry);
}

// 원본에 한반도가 비었거나 틀린 해에 끼워 넣을 도형
async function loadBorrowedKoreaGeoms() {
  return {
    gojoseonEarly: await borrowGeometry('world_bc2000.geojson', 'Koreans'),
    gojoseonLate: await borrowGeometry('world_bc400.geojson', 'Gojoseon'),
    unifiedSilla: await borrowGeometry('world_800.geojson', 'Silia'),
    balhae: await borrowGeometry('world_800.geojson', 'Parhae'),
  };
}

function borrowedKoreaFeatures(year) {
  const make = (n, geometry) => ({ type: 'Feature', properties: { n, k: 1 }, geometry });
  if (year === -2333) return [make('Gojoseon', borrowed.gojoseonEarly)];
  if ([-500, -323, -300, -200].includes(year)) return [make('Gojoseon', borrowed.gojoseonLate)];
  if (year === 676) return [make('Silla', borrowed.unifiedSilla)];
  if (year === 698) {
    return [make('Balhae', borrowed.balhae), make('Silla', borrowed.unifiedSilla)];
  }
  return [];
}

// 끼워 넣은 도형과 겹치는 원본 이름
const REPLACED_NAMES = {
  676: ['silla', 'paekche'],
  698: ['silla', 'paekche', 'koguryo'],
  936: ['silla'],
};

async function processSnapshot(snap) {
  const outFile = `y_${snap.year < 0 ? 'bc' + Math.abs(snap.year) : snap.year}.topo.json`;
  const outPath = path.join(OUT_DIR, outFile);

  const geo = await fetchSource(snap.file);

  const cleanedFeatures = [];
  const replaceFullKorea =
    (snap.year >= 918 && snap.year <= 1910) || // Goryeo, Joseon, Korean Empire
    (snap.year >= 1945 && snap.year <= 2010); // Divided modern Korea (crisp 50m shapes)

  for (const f of geo.features || []) {
    if (!f || !f.geometry) continue;
    const gtype = f.geometry.type;
    if (gtype !== 'Polygon' && gtype !== 'MultiPolygon') continue;

    const props = f.properties || {};
    let name = String(props.NAME || props.ABBREVN || '').trim();
    let subjectTo = String(props.SUBJECTO || '').trim();
    const partOf = String(props.PARTOF || '').trim();
    if (!name && !subjectTo && !partOf) continue;

    // Historical accuracy fix #1: In upstream world_1400.geojson, China is mistakenly labeled "Great Khanate"
    // even though Ming Dynasty overthrew Yuan in 1368!
    if ((snap.year === 1400 || snap.year === 1368) && name === 'Great Khanate') {
      name = 'Ming Empire';
      subjectTo = '';
    }
    // 원본의 오타. 그대로 두면 통일신라가 이름 없는 부족으로 나온다
    if (name === 'Silia') name = 'Silla';
    // Upstream world_1400 also had "Shogun Japan (Kamakura)" instead of Ashikaga/Muromachi Shogunate
    if ((snap.year === 1400 || snap.year === 1368) && name === 'Shogun Japan (Kamakura)') {
      name = 'Japan (Muromachi Shogunate)';
    }

    const lowerName = name.toLowerCase();
    // Skip coarse/broken upstream Korea polygons when we inject our crisp full-peninsula Korea geometry
    if (
      replaceFullKorea &&
      (lowerName === 'korea' ||
        lowerName === 'goryeo' ||
        lowerName === 'joseon' ||
        lowerName === 'korea, republic of' ||
        lowerName === "korea, democratic people's republic of" ||
        lowerName === 'korea (usa)' ||
        lowerName === 'korea (ussr)')
    ) {
      continue;
    }

    if (REPLACED_NAMES[snap.year]?.includes(lowerName)) continue;

    const fixedGeom = fixGeometryWinding(f.geometry);
    // Drop degenerate tiny/broken features that still exceed hemisphere
    if (geoArea(fixedGeom) > 2 * Math.PI) continue;

    const displayName = name || subjectTo || partOf;
    cleanedFeatures.push({
      type: 'Feature',
      properties: {
        n: displayName,
        ...(subjectTo && subjectTo !== displayName ? { s: subjectTo } : {}),
        ...(partOf && partOf !== displayName ? { p: partOf } : {}),
      },
      geometry: fixedGeom,
    });
  }

  // Historical accuracy fix #2: Inject crisp, accurate Korean Peninsula geometries on top!
  cleanedFeatures.push(...borrowedKoreaFeatures(snap.year));
  if (koreaGeoms) {
    if (snap.year >= 918 && snap.year <= 1391) {
      // Goryeo (even during 1279-1356 Yuan interference, Goryeo remained an independent kingdom!)
      cleanedFeatures.push({
        type: 'Feature',
        properties: {
          n: 'Goryeo',
          ...(snap.year === 1279 || snap.year === 1300 ? { s: '원 간섭기 (독립 왕조)' } : {}),
          k: 1, // priority flag so it draws cleanly on top
        },
        geometry: koreaGeoms.unified,
      });
    } else if (snap.year >= 1392 && snap.year <= 1896) {
      // Joseon Dynasty (full peninsula, never cut in half!)
      cleanedFeatures.push({
        type: 'Feature',
        properties: { n: 'Joseon', k: 1 },
        geometry: koreaGeoms.unified,
      });
    } else if (snap.year >= 1897 && snap.year <= 1909) {
      // Korean Empire
      cleanedFeatures.push({
        type: 'Feature',
        properties: { n: 'Korean Empire', k: 1 },
        geometry: koreaGeoms.unified,
      });
    } else if (snap.year >= 1910 && snap.year <= 1938) {
      // 일본 제국 도형 하나에 묻히지 않도록 식민지 한반도를 따로 표시한다
      cleanedFeatures.push({
        type: 'Feature',
        properties: { n: 'Korea (Japanese rule)', s: 'Empire of Japan', k: 1 },
        geometry: koreaGeoms.unified,
      });
    } else if (snap.year === 1945) {
      if (koreaGeoms.north) {
        cleanedFeatures.push({
          type: 'Feature',
          properties: { n: 'Korea (USSR)', k: 1 },
          geometry: koreaGeoms.north,
        });
      }
      if (koreaGeoms.south) {
        cleanedFeatures.push({
          type: 'Feature',
          properties: { n: 'Korea (USA)', k: 1 },
          geometry: koreaGeoms.south,
        });
      }
    } else if (snap.year >= 1960 && snap.year <= 2010) {
      if (koreaGeoms.north) {
        cleanedFeatures.push({
          type: 'Feature',
          properties: { n: "Korea, Democratic People's Republic of", k: 1 },
          geometry: koreaGeoms.north,
        });
      }
      if (koreaGeoms.south) {
        cleanedFeatures.push({
          type: 'Feature',
          properties: { n: 'Korea, Republic of', k: 1 },
          geometry: koreaGeoms.south,
        });
      }
    }
  }

  const cleanedGeo = { type: 'FeatureCollection', features: cleanedFeatures };
  // Keep 100% lossless historical border vertices (no blocky simplification!), just compact quantized TopoJSON
  let topo = topology({ polities: cleanedGeo }, 1e5);

  // Verify decoded features count
  const verifyFc = topoFeature(topo, topo.objects.polities);
  const jsonStr = JSON.stringify(topo);
  await fs.writeFile(outPath, jsonStr, 'utf8');
  return {
    year: snap.year,
    file: outFile,
    features: verifyFc.features.length,
    sizeKB: Math.round(jsonStr.length / 1024),
  };
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  koreaGeoms = await loadCrispKoreaGeoms();
  borrowed = await loadBorrowedKoreaGeoms();

  // Copy BOTH 50m (fast initial load) AND 10m (ultra-sharp zoom-in detail!) Natural Earth landmasses
  await fs.copyFile(
    path.resolve('node_modules/world-atlas/land-50m.json'),
    path.join(OUT_DIR, 'land-50m.json')
  );
  await fs.copyFile(
    path.resolve('node_modules/world-atlas/land-10m.json'),
    path.join(OUT_DIR, 'land-10m.json')
  );
  console.log('Copied land-50m.json & land-10m.json (high-res zoom layer)');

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
  console.log(`Done! ${results.length} snapshots, total ${(totalKB / 1024).toFixed(2)} MB (full lossless detail).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
