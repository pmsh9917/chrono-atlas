import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { geoNaturalEarth1, geoPath, geoGraticule10, geoInterpolate } from 'd3-geo';
import { zoom as d3Zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import { select } from 'd3-selection';
import 'd3-transition';
import { easeCubicInOut } from 'd3-ease';
import type { FeatureCollection } from 'geojson';
import { Plus, Minus, RotateCcw, Compass } from 'lucide-react';
import type { HistoricalEvent, HistoricalAction, PrologueStage } from '../types/history';
import type { PolityFeature, PolityFeatureCollection } from '../services/mapLoader';
import { findPolityAtPoint } from '../services/mapLoader';
import { resolvePolityDisplay } from '../data/polities';
import { CATEGORY_META, formatYear } from '../data/events';
import { WORLD_CITIES } from '../data/worldCities';

export interface CameraTarget {
  lng: number;
  lat: number;
  zoom: number;
  nonce: number;
}

interface WorldAtlasMapProps {
  mode: 'prologue' | 'history';
  prologueStage: PrologueStage | null;
  currentYear: number;
  baseLand: FeatureCollection | null;
  highResLand: FeatureCollection | null;
  polities: PolityFeatureCollection | null;
  activeEvents: HistoricalEvent[];
  activeActions: HistoricalAction[];
  selectedEventId: string | null;
  selectedPolityName: string | null;
  clickedCoord: { lng: number; lat: number } | null;
  cameraTarget: CameraTarget | null;
  onSelectEvent: (ev: HistoricalEvent) => void;
  onMapLocationClick: (lng: number, lat: number, polity: PolityFeature | null) => void;
  onProloguePointClick?: (point: { lat: number; lng: number; label: string; detail: string }) => void;
  onZoomChange?: (k: number) => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const STARS = Array.from({ length: 110 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
  return {
    x: s1 - Math.floor(s1),
    y: s2 - Math.floor(s2),
    r: i % 3 === 0 ? 1.4 : 0.85,
    a: 0.2 + (i % 5) * 0.12,
  };
});

export const WorldAtlasMap: React.FC<WorldAtlasMapProps> = ({
  mode,
  prologueStage,
  currentYear,
  baseLand,
  highResLand,
  polities,
  activeEvents,
  activeActions,
  selectedEventId,
  selectedPolityName,
  clickedCoord,
  cameraTarget,
  onSelectEvent,
  onMapLocationClick,
  onProloguePointClick,
  onZoomChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const interactionRef = useRef<SVGSVGElement>(null);

  const [size, setSize] = useState({ width: 1280, height: 760 });
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);
  const transformRef = useRef<ZoomTransform>(zoomIdentity);

  const [hoverPolity, setHoverPolity] = useState<{
    rawName: string;
    nameKo: string;
    isRecognized: boolean;
    x: number;
    y: number;
  } | null>(null);

  const [hoverEvent, setHoverEvent] = useState<{
    ev: HistoricalEvent;
    x: number;
    y: number;
  } | null>(null);

  const zoomBehaviorRef = useRef<ReturnType<typeof d3Zoom<SVGSVGElement, unknown>> | null>(null);
  const dragMovedRef = useRef(false);
  const animPhaseRef = useRef(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.floor(entry.contentRect.width));
        const h = Math.max(320, Math.floor(entry.contentRect.height));
        setSize({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const projection = useMemo(() => {
    const padX = Math.max(20, size.width * 0.03);
    const padTop = 78;
    const padBottom = 148;
    return geoNaturalEarth1().fitExtent(
      [
        [padX, padTop],
        [size.width - padX, Math.max(padTop + 200, size.height - padBottom)],
      ],
      { type: 'Sphere' }
    );
  }, [size.width, size.height]);

  const graticule = useMemo(() => geoGraticule10(), []);

  useEffect(() => {
    const svgEl = interactionRef.current;
    if (!svgEl) return;

    const zb = d3Zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 18])
      .translateExtent([
        [-size.width * 0.6, -size.height * 0.5],
        [size.width * 1.6, size.height * 1.5],
      ])
      .on('start', () => {
        dragMovedRef.current = false;
      })
      .on('zoom', (event) => {
        if (event.sourceEvent && event.sourceEvent.type === 'mousemove') {
          dragMovedRef.current = true;
        }
        transformRef.current = event.transform;
        setTransform(event.transform);
        onZoomChange?.(event.transform.k);
      });

    zoomBehaviorRef.current = zb;
    const sel = select(svgEl);
    sel.call(zb).on('dblclick.zoom', null);

    return () => {
      sel.on('.zoom', null);
    };
  }, [size.width, size.height, onZoomChange]);

  useEffect(() => {
    if (!cameraTarget || !interactionRef.current || !zoomBehaviorRef.current) return;
    const pt = projection([cameraTarget.lng, cameraTarget.lat]);
    if (!pt) return;

    const k = Math.max(1, Math.min(18, cameraTarget.zoom));
    const tx = size.width * 0.44 - pt[0] * k;
    const ty = (size.height - 60) * 0.5 - pt[1] * k;
    const targetTransform = zoomIdentity.translate(tx, ty).scale(k);

    select(interactionRef.current)
      .transition()
      .duration(780)
      .ease(easeCubicInOut)
      .call(zoomBehaviorRef.current.transform, targetTransform);
  }, [cameraTarget, projection, size.width, size.height]);

  const handleZoomBy = useCallback((factor: number) => {
    if (!interactionRef.current || !zoomBehaviorRef.current) return;
    select(interactionRef.current)
      .transition()
      .duration(320)
      .call(zoomBehaviorRef.current.scaleBy, factor);
  }, []);

  const handleResetZoom = useCallback(() => {
    if (!interactionRef.current || !zoomBehaviorRef.current) return;
    select(interactionRef.current)
      .transition()
      .duration(550)
      .ease(easeCubicInOut)
      .call(zoomBehaviorRef.current.transform, zoomIdentity);
  }, []);

  // Precompute label anchors & metadata per snapshot
  const polityRenderCache = useMemo(() => {
    if (!polities) return [];
    const pathGen = geoPath(projection);
    return polities.features.map((f) => {
      const rawName = f.properties?.n || '';
      const resolved = resolvePolityDisplay(rawName, currentYear);
      const bounds = pathGen.bounds(f);
      const area = pathGen.area(f);
      const centroid = pathGen.centroid(f);
      const boxW = Math.abs(bounds[1][0] - bounds[0][0]);
      const boxH = Math.abs(bounds[1][1] - bounds[0][1]);
      return {
        feature: f,
        rawName,
        nameKo: resolved.nameKo,
        color: resolved.color,
        isMajor: !!resolved.info,
        isRecognizedState: resolved.isRecognizedState,
        isPriorityKorea: f.properties?.k === 1,
        area,
        centroid,
        boxW,
        boxH,
      };
    });
  }, [polities, projection, currentYear]);

  // Select 1:10M ultra-sharp coastline when zoomed in (`k >= 2.8`), 50M for fast global sweeps
  const activeLand = transform.k >= 2.8 && highResLand ? highResLand : baseLand;

  const drawCanvas = useCallback(
    (phase: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(size.width * dpr);
      const targetH = Math.floor(size.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Deep space backdrop
      const bgGrad = ctx.createRadialGradient(
        size.width * 0.5,
        size.height * 0.45,
        40,
        size.width * 0.5,
        size.height * 0.5,
        Math.max(size.width, size.height) * 0.78
      );
      bgGrad.addColorStop(0, '#0a162b');
      bgGrad.addColorStop(0.55, '#060c1a');
      bgGrad.addColorStop(1, '#03060e');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, size.width, size.height);

      for (const s of STARS) {
        ctx.fillStyle = `rgba(186, 230, 253, ${s.a * (0.7 + 0.3 * Math.sin(phase + s.x * 10))})`;
        ctx.beginPath();
        ctx.arc(s.x * size.width, s.y * size.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const t = transformRef.current;
      ctx.translate(t.x, t.y);
      ctx.scale(t.k, t.k);

      const path = geoPath(projection, ctx);

      // 2. Globe Ocean Sphere
      ctx.beginPath();
      path({ type: 'Sphere' });
      const oceanGrad = ctx.createRadialGradient(
        size.width * 0.5,
        size.height * 0.45,
        10,
        size.width * 0.5,
        size.height * 0.45,
        size.width * 0.55
      );
      if (mode === 'prologue' && prologueStage?.visualMode === 'creation_light') {
        oceanGrad.addColorStop(0, '#1c182c');
        oceanGrad.addColorStop(0.6, '#0a1024');
        oceanGrad.addColorStop(1, '#040611');
      } else if (mode === 'prologue' && prologueStage?.visualMode === 'flood') {
        oceanGrad.addColorStop(0, '#0c2a4d');
        oceanGrad.addColorStop(0.6, '#071b36');
        oceanGrad.addColorStop(1, '#030c1c');
      } else {
        oceanGrad.addColorStop(0, '#0d1f3a');
        oceanGrad.addColorStop(0.65, '#081427');
        oceanGrad.addColorStop(1, '#050b18');
      }
      ctx.fillStyle = oceanGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 1.2 / t.k;
      ctx.stroke();

      // 3. Graticule
      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.075)';
      ctx.lineWidth = 0.65 / t.k;
      ctx.stroke();

      // 4. Base High-Res Landmasses
      if (activeLand) {
        ctx.beginPath();
        path(activeLand);
        if (mode === 'prologue' && prologueStage?.visualMode === 'creation_light') {
          ctx.fillStyle = 'rgba(38, 48, 72, 0.55)';
        } else if (mode === 'prologue' && prologueStage?.visualMode === 'flood') {
          ctx.fillStyle = 'rgba(14, 48, 86, 0.55)';
        } else {
          ctx.fillStyle = '#111d33';
        }
        ctx.fill();
      }

      // 5A. Creation Prologue Cinematic Visuals
      if (mode === 'prologue' && prologueStage) {
        const vm = prologueStage.visualMode;

        if (vm === 'creation_light') {
          const c = projection([44, 33]);
          if (c) {
            for (let r = 1; r <= 5; r++) {
              const rad = ((phase * 28 + r * 52) % 280) / Math.sqrt(t.k);
              const alpha = Math.max(0, 1 - rad / 280) * 0.45;
              ctx.beginPath();
              ctx.arc(c[0], c[1], rad, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(251, 191, 36, ${alpha})`;
              ctx.lineWidth = 2 / t.k;
              ctx.stroke();
            }
            const glow = ctx.createRadialGradient(c[0], c[1], 2, c[0], c[1], 115);
            glow.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
            glow.addColorStop(0.28, 'rgba(251, 191, 36, 0.55)');
            glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(c[0], c[1], 115, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (vm === 'eden') {
          const c = projection([45, 32]);
          if (c) {
            const g = ctx.createRadialGradient(c[0], c[1], 2, c[0], c[1], 75 / Math.sqrt(t.k));
            g.addColorStop(0, 'rgba(52, 211, 153, 0.72)');
            g.addColorStop(0.5, 'rgba(16, 185, 129, 0.25)');
            g.addColorStop(1, 'rgba(16, 185, 129, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(c[0], c[1], 75 / Math.sqrt(t.k), 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (vm === 'flood') {
          const ararat = projection([44.3, 39.7]);
          if (ararat) {
            for (let r = 1; r <= 4; r++) {
              const rad = ((phase * 34 + r * 42) % 190) / Math.sqrt(t.k);
              ctx.beginPath();
              ctx.arc(ararat[0], ararat[1], rad, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0, 1 - rad / 190) * 0.6})`;
              ctx.lineWidth = 2.2 / t.k;
              ctx.stroke();
            }
            // Rainbow Covenant Arc over Ararat!
            const rbColors = ['#ef4444', '#f59e0b', '#10b981', '#38bdf8', '#a855f7'];
            rbColors.forEach((col, i) => {
              ctx.beginPath();
              ctx.arc(ararat[0], ararat[1] + 2 / t.k, (22 + i * 3) / t.k, Math.PI, Math.PI * 2);
              ctx.strokeStyle = hexToRgba(col, 0.78);
              ctx.lineWidth = 1.8 / t.k;
              ctx.stroke();
            });
          }
        } else if (vm === 'babel' && prologueStage.arcs) {
          for (const arc of prologueStage.arcs) {
            const interp = geoInterpolate(arc.from, arc.to);
            const steps = 28;
            ctx.beginPath();
            let prevB: [number, number] | null = null;
            for (let i = 0; i <= steps; i++) {
              const p = projection(interp(i / steps));
              if (!p) continue;
              if (i === 0 || (prevB && Math.abs(p[0] - prevB[0]) > size.width * 0.35)) {
                ctx.moveTo(p[0], p[1]);
              } else {
                ctx.lineTo(p[0], p[1]);
              }
              prevB = p;
            }
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.76)';
            ctx.lineWidth = 2.2 / t.k;
            ctx.setLineDash([6 / t.k, 4 / t.k]);
            ctx.lineDashOffset = -(phase * 16) / t.k;
            ctx.stroke();
            ctx.setLineDash([]);

            const pulseT = (phase * 0.28) % 1;
            const head = projection(interp(pulseT));
            if (head) {
              ctx.beginPath();
              ctx.arc(head[0], head[1], 3.8 / t.k, 0, Math.PI * 2);
              ctx.fillStyle = '#fef3c7';
              ctx.fill();
            }
          }
        } else if (vm === 'first_nations') {
          const cradles: [number, number][] = [
            [45.6, 31.3],
            [31.2, 29.9],
            [68.1, 27.3],
            [114.3, 36.1],
            [125.8, 39.0],
          ];
          for (const pt of cradles) {
            const p = projection(pt);
            if (!p) continue;
            const g = ctx.createRadialGradient(p[0], p[1], 1, p[0], p[1], 42 / Math.sqrt(t.k));
            g.addColorStop(0, 'rgba(56, 189, 248, 0.72)');
            g.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p[0], p[1], 42 / Math.sqrt(t.k), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5B. Historical Polities clipped razor-sharply inside High-Res Landmass silhouette!
      if (mode === 'history' && polityRenderCache.length > 0) {
        const hoveredRaw = hoverPolity?.rawName || null;

        ctx.save();
        if (activeLand) {
          ctx.beginPath();
          path(activeLand);
          ctx.clip();
        }

        for (const item of polityRenderCache) {
          const isHovered = hoveredRaw !== null && item.rawName === hoveredRaw;
          const isSelected = selectedPolityName !== null && item.rawName === selectedPolityName;

          ctx.beginPath();
          path(item.feature);

          if (!item.isRecognizedState) {
            // Keep minor tribal / prehistoric polygons subtle & clean (no messy colorful patchwork!)
            const tribalAlpha = isSelected ? 0.34 : isHovered ? 0.24 : 0.08;
            ctx.fillStyle = hexToRgba('#475569', tribalAlpha);
            ctx.fill();
            if (isHovered || isSelected) {
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
              ctx.lineWidth = 1 / t.k;
              ctx.stroke();
            }
            continue;
          }

          const fillAlpha = isSelected
            ? 0.66
            : isHovered
            ? 0.56
            : item.isPriorityKorea
            ? 0.52
            : item.isMajor
            ? 0.38
            : 0.28;
          ctx.fillStyle = hexToRgba(item.color, fillAlpha);
          ctx.fill();

          ctx.strokeStyle = isSelected
            ? '#ffffff'
            : isHovered
            ? '#e0f2fe'
            : hexToRgba(item.color, item.isMajor || item.isPriorityKorea ? 0.85 : 0.55);
          ctx.lineWidth = (isSelected ? 2.2 : isHovered ? 1.6 : 0.95) / t.k;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6. Crisp Luminous Coastline Outline ON TOP of clipped territories!
      if (activeLand) {
        ctx.beginPath();
        path(activeLand);
        ctx.strokeStyle =
          t.k >= 3 ? 'rgba(125, 211, 252, 0.42)' : 'rgba(56, 189, 248, 0.26)';
        ctx.lineWidth = (t.k >= 3 ? 0.95 : 0.72) / t.k;
        ctx.stroke();
      }

      // 7. Smart Polity Labels (ONLY recognized historical states — zero cryptic English micro-tribes!)
      if (mode === 'history' && polityRenderCache.length > 0) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const placedBoxes: { x0: number; y0: number; x1: number; y1: number }[] = [];

        const labelCandidates = polityRenderCache
          .filter((item) => item.isRecognizedState)
          .sort((a, b) => {
            const scoreA = a.area * (a.isPriorityKorea ? 5 : a.isMajor ? 2.6 : 1);
            const scoreB = b.area * (b.isPriorityKorea ? 5 : b.isMajor ? 2.6 : 1);
            return scoreB - scoreA;
          });

        for (const item of labelCandidates) {
          const screenW = item.boxW * t.k;
          const screenH = item.boxH * t.k;
          const minDim = item.isPriorityKorea ? 12 : item.isMajor ? (t.k >= 5 ? 10 : 24) : 40;
          const minH = item.isMajor || item.isPriorityKorea ? (t.k >= 5 ? 8 : 14) : 14;
          if (screenW < minDim || screenH < minH) continue;
          if (!Number.isFinite(item.centroid[0]) || !Number.isFinite(item.centroid[1])) continue;

          const fontSize = Math.max(8.5, Math.min(13.5, 9.5 + Math.log2(t.k + 1) * 1.1)) / t.k;
          const label = item.nameKo.length > 14 ? item.nameKo.slice(0, 13) + '…' : item.nameKo;
          const estHalfW = (label.length * fontSize * 0.55) / 2 + 4 / t.k;
          const estHalfH = fontSize * 0.7;

          const cx = item.centroid[0];
          const cy = item.centroid[1];

          let overlaps = false;
          for (const b of placedBoxes) {
            if (cx - estHalfW < b.x1 && cx + estHalfW > b.x0 && cy - estHalfH < b.y1 && cy + estHalfH > b.y0) {
              overlaps = true;
              break;
            }
          }
          if (overlaps) continue;
          placedBoxes.push({ x0: cx - estHalfW, y0: cy - estHalfH, x1: cx + estHalfW, y1: cy + estHalfH });

          ctx.font = `700 ${fontSize}px "Noto Sans KR", sans-serif`;
          ctx.lineWidth = 2.8 / t.k;
          ctx.strokeStyle = 'rgba(4, 8, 18, 0.9)';
          ctx.strokeText(label, cx, cy);
          ctx.fillStyle = item.isPriorityKorea
            ? '#fef08a'
            : item.isMajor
            ? 'rgba(241, 245, 249, 0.96)'
            : 'rgba(203, 213, 225, 0.84)';
          ctx.fillText(label, cx, cy);
        }
      }

      // 8. Zoom-In Progressive Historical Cities Layer!
      if (mode === 'history' && t.k >= 2.1) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        for (const city of WORLD_CITIES) {
          if (t.k < city.minZoom) continue;
          const p = projection([city.lng, city.lat]);
          if (!p) continue;

          // Glowing diamond dot
          const r = (city.isKorea ? 2.6 : 2.1) / t.k;
          ctx.fillStyle = city.isKorea ? '#fbbf24' : '#7dd3fc';
          ctx.beginPath();
          ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#050811';
          ctx.lineWidth = 0.9 / t.k;
          ctx.stroke();

          const cFont = (city.isKorea ? 9.5 : 8.5) / t.k;
          ctx.font = `500 ${cFont}px "Noto Sans KR", sans-serif`;
          ctx.lineWidth = 2.2 / t.k;
          ctx.strokeStyle = 'rgba(4, 8, 18, 0.92)';
          ctx.strokeText(city.nameKo, p[0] + 4.5 / t.k, p[1]);
          ctx.fillStyle = city.isKorea ? 'rgba(254, 240, 138, 0.92)' : 'rgba(186, 230, 253, 0.82)';
          ctx.fillText(city.nameKo, p[0] + 4.5 / t.k, p[1]);
        }
      }

      // 9. LIVE ANIMATED HISTORICAL ACTIONS (Invasion Arrows, Counterattacks, Revolutions, Collapses, Voyages!)
      if (mode === 'history' && activeActions.length > 0) {
        for (const act of activeActions) {
          const isStationary = act.from[0] === act.to[0] && act.from[1] === act.to[1];

          if (isStationary) {
            const p = projection(act.from);
            if (!p) continue;
            // Expanding dramatic shockwaves for revolutions & empire collapses
            for (let ring = 0; ring < 3; ring++) {
              const progress = (phase * 0.65 + ring * 0.33) % 1;
              const rad = (6 + progress * 34) / Math.sqrt(t.k);
              ctx.beginPath();
              ctx.arc(p[0], p[1], rad, 0, Math.PI * 2);
              ctx.strokeStyle = hexToRgba(act.color, (1 - progress) * 0.85);
              ctx.lineWidth = (2.4 / t.k);
              ctx.stroke();
            }
          } else {
            // Animated geodesic invasion / counterattack / voyage arrow!
            const interp = geoInterpolate(act.from, act.to);
            const steps = 28;
            ctx.beginPath();
            let prevPt: [number, number] | null = null;
            let lastPt: [number, number] | null = null;
            let prevStepPt: [number, number] | null = null;
            for (let i = 0; i <= steps; i++) {
              const pt = projection(interp(i / steps));
              if (!pt) continue;
              if (i === 0 || (prevStepPt && Math.abs(pt[0] - prevStepPt[0]) > size.width * 0.35)) {
                ctx.moveTo(pt[0], pt[1]);
              } else {
                ctx.lineTo(pt[0], pt[1]);
              }
              prevStepPt = pt;
              if (i === steps - 1) prevPt = pt;
              if (i === steps) lastPt = pt;
            }
            ctx.strokeStyle = hexToRgba(act.color, 0.88);
            ctx.lineWidth = (act.type === 'invasion' || act.type === 'counterattack' ? 2.6 : 2.0) / t.k;
            ctx.setLineDash([7 / t.k, 4.5 / t.k]);
            ctx.lineDashOffset = -(phase * 22) / t.k;
            ctx.stroke();
            ctx.setLineDash([]);

            // Flying comet head traveling along arrow
            const cometT = (phase * 0.42) % 1;
            const comet = projection(interp(cometT));
            if (comet) {
              ctx.beginPath();
              ctx.arc(comet[0], comet[1], 3.8 / t.k, 0, Math.PI * 2);
              ctx.fillStyle = '#ffffff';
              ctx.fill();
              ctx.beginPath();
              ctx.arc(comet[0], comet[1], 7.5 / t.k, 0, Math.PI * 2);
              ctx.fillStyle = hexToRgba(act.color, 0.35);
              ctx.fill();
            }

            // Crisp Arrowhead + Impact Shockwave at target
            if (prevPt && lastPt) {
              const angle = Math.atan2(lastPt[1] - prevPt[1], lastPt[0] - prevPt[0]);
              const headLen = 8.5 / t.k;
              ctx.beginPath();
              ctx.moveTo(lastPt[0], lastPt[1]);
              ctx.lineTo(
                lastPt[0] - headLen * Math.cos(angle - Math.PI / 6),
                lastPt[1] - headLen * Math.sin(angle - Math.PI / 6)
              );
              ctx.lineTo(
                lastPt[0] - headLen * Math.cos(angle + Math.PI / 6),
                lastPt[1] - headLen * Math.sin(angle + Math.PI / 6)
              );
              ctx.closePath();
              ctx.fillStyle = act.color;
              ctx.fill();

              // Impact clash ring at destination
              const clash = (phase * 0.9) % 1;
              ctx.beginPath();
              ctx.arc(lastPt[0], lastPt[1], (4 + clash * 18) / t.k, 0, Math.PI * 2);
              ctx.strokeStyle = hexToRgba(act.color, (1 - clash) * 0.85);
              ctx.lineWidth = 1.8 / t.k;
              ctx.stroke();
            }
          }
        }
      }

      ctx.restore();
    },
    [
      size,
      projection,
      graticule,
      activeLand,
      mode,
      prologueStage,
      polityRenderCache,
      hoverPolity,
      selectedPolityName,
      activeActions,
    ]
  );

  // Continuous smooth 60fps animation whenever prologue OR active animated wars/revolutions exist
  const needsAnimation = mode === 'prologue' || activeActions.length > 0;

  useEffect(() => {
    drawCanvas(animPhaseRef.current);
  }, [drawCanvas, transform]);

  useEffect(() => {
    if (!needsAnimation) return;
    let rafId = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      animPhaseRef.current += dt;
      drawCanvas(animPhaseRef.current);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [needsAnimation, drawCanvas]);

  const screenToGeo = useCallback(
    (clientX: number, clientY: number): { lng: number; lat: number; sx: number; sy: number } | null => {
      const svg = interactionRef.current;
      if (!svg || !projection.invert) return null;
      const rect = svg.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const t = transformRef.current;
      const projX = (sx - t.x) / t.k;
      const projY = (sy - t.y) / t.k;
      const geo = projection.invert([projX, projY]);
      if (!geo || !Number.isFinite(geo[0]) || !Number.isFinite(geo[1])) return null;
      return { lng: geo[0], lat: geo[1], sx, sy };
    },
    [projection]
  );

  const lastHoverCheckRef = useRef(0);
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (mode !== 'history' || !polities) {
        if (hoverPolity) setHoverPolity(null);
        return;
      }
      const now = performance.now();
      if (now - lastHoverCheckRef.current < 45) return;
      lastHoverCheckRef.current = now;

      const geo = screenToGeo(e.clientX, e.clientY);
      if (!geo) {
        setHoverPolity(null);
        return;
      }
      const hit = findPolityAtPoint(polities, geo.lng, geo.lat);
      if (hit && hit.properties?.n) {
        const res = resolvePolityDisplay(hit.properties.n, currentYear);
        setHoverPolity({
          rawName: hit.properties.n,
          nameKo: res.nameKo,
          isRecognized: res.isRecognizedState,
          x: geo.sx,
          y: geo.sy,
        });
      } else {
        setHoverPolity(null);
      }
    },
    [mode, polities, screenToGeo, currentYear, hoverPolity]
  );

  const handleSvgClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (dragMovedRef.current) return;
      const geo = screenToGeo(e.clientX, e.clientY);
      if (!geo) return;
      const hit = mode === 'history' ? findPolityAtPoint(polities, geo.lng, geo.lat) : null;
      onMapLocationClick(geo.lng, geo.lat, hit);
    },
    [screenToGeo, mode, polities, onMapLocationClick]
  );

  // Project active events AND compute non-overlapping floating callout labels when zoomed out!
  const projectedEvents = useMemo(() => {
    if (mode !== 'history') return [];
    const placedLabels: { x0: number; y0: number; x1: number; y1: number }[] = [];

    return activeEvents
      .map((ev) => {
        const p = projection([ev.lng, ev.lat]);
        if (!p) return null;
        const x = p[0] * transform.k + transform.x;
        const y = p[1] * transform.k + transform.y;

        // Show compact live event title chips right on the map so zoomed-out view visually shows world history erupting!
        let showChip = false;
        if (ev.importance >= 2 && x > 40 && x < size.width - 420 && y > 90 && y < size.height - 170) {
          const shortTitle = ev.title.split('—')[0].trim().slice(0, 18);
          const w = shortTitle.length * 9 + 24;
          const h = 22;
          const bx0 = x + 10;
          const by0 = y - 11;
          const bx1 = bx0 + w;
          const by1 = by0 + h;
          const hits = placedLabels.some(
            (b) => bx0 < b.x1 && bx1 > b.x0 && by0 < b.y1 && by1 > b.y0
          );
          if (!hits && placedLabels.length < (transform.k < 2.2 ? 6 : 10)) {
            placedLabels.push({ x0: bx0, y0: by0, x1: bx1, y1: by1 });
            showChip = true;
          }
        }

        return { ev, x, y, showChip };
      })
      .filter(
        (x): x is { ev: HistoricalEvent; x: number; y: number; showChip: boolean } => x !== null
      );
  }, [mode, activeEvents, projection, transform, size.width, size.height]);

  // Project action battle/revolution floating badges with simple vertical de-overlap
  const projectedActionLabels = useMemo(() => {
    if (mode !== 'history' || activeActions.length === 0) return [];
    const placed: { x: number; y: number }[] = [];
    return activeActions
      .map((act) => {
        const isStationary = act.from[0] === act.to[0] && act.from[1] === act.to[1];
        // For antimeridian-crossing Pacific arcs, anchor badge near the target side so it stays legible
        const crossesDateLine = Math.abs(act.from[0] - act.to[0]) > 180;
        const anchorCoord = isStationary
          ? act.from
          : crossesDateLine
          ? act.to
          : geoInterpolate(act.from, act.to)(0.52);
        const p = projection(anchorCoord);
        if (!p) return null;
        const x = p[0] * transform.k + transform.x;
        let y = p[1] * transform.k + transform.y;
        for (const prev of placed) {
          if (Math.abs(prev.x - x) < 170 && Math.abs(prev.y - y) < 26) {
            y -= 26;
          }
        }
        placed.push({ x, y });
        return { act, x, y };
      })
      .filter(Boolean) as { act: HistoricalAction; x: number; y: number }[];
  }, [mode, activeActions, projection, transform]);

  const projectedProloguePoints = useMemo(() => {
    if (mode !== 'prologue' || !prologueStage) return [];
    return prologueStage.keyPoints
      .map((pt) => {
        const p = projection([pt.lng, pt.lat]);
        if (!p) return null;
        return {
          pt,
          x: p[0] * transform.k + transform.x,
          y: p[1] * transform.k + transform.y,
        };
      })
      .filter(Boolean) as {
      pt: { lat: number; lng: number; label: string; detail: string };
      x: number;
      y: number;
    }[];
  }, [mode, prologueStage, projection, transform]);

  const clickedScreenPos = useMemo(() => {
    if (!clickedCoord) return null;
    const p = projection([clickedCoord.lng, clickedCoord.lat]);
    if (!p) return null;
    return {
      x: p[0] * transform.k + transform.x,
      y: p[1] * transform.k + transform.y,
    };
  }, [clickedCoord, projection, transform]);

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none bg-[#050811]">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />

      <svg
        ref={interactionRef}
        width={size.width}
        height={size.height}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          setHoverPolity(null);
          setHoverEvent(null);
        }}
        onClick={handleSvgClick}
      >
        {/* Clicked Location Glowing Crosshair Pin */}
        {clickedScreenPos && (
          <g
            transform={`translate(${clickedScreenPos.x}, ${clickedScreenPos.y})`}
            className="pointer-events-none"
          >
            <circle r="16" fill="rgba(56, 189, 248, 0.16)" stroke="#38bdf8" strokeWidth="1.5" />
            <circle r="5" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
            <line x1="-22" y1="0" x2="-9" y2="0" stroke="#38bdf8" strokeWidth="1.2" opacity="0.85" />
            <line x1="9" y1="0" x2="22" y2="0" stroke="#38bdf8" strokeWidth="1.2" opacity="0.85" />
            <line x1="0" y1="-22" x2="0" y2="-9" stroke="#38bdf8" strokeWidth="1.2" opacity="0.85" />
            <line x1="0" y1="9" x2="0" y2="22" stroke="#38bdf8" strokeWidth="1.2" opacity="0.85" />
          </g>
        )}

        {/* Prologue Key Point Markers */}
        {projectedProloguePoints.map(({ pt, x, y }, idx) => (
          <g
            key={`${pt.label}-${idx}`}
            transform={`translate(${x}, ${y})`}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onProloguePointClick?.(pt);
            }}
          >
            <circle
              r="14"
              fill={prologueStage?.accentColor || '#fbbf24'}
              opacity="0.22"
              className="animate-pulse"
            />
            <circle
              r="5.5"
              fill={prologueStage?.accentColor || '#fbbf24'}
              stroke="#ffffff"
              strokeWidth="1.8"
            />
            <g transform="translate(10, -4)">
              <rect
                x="-2"
                y="-11"
                width={pt.label.length * 10.5 + 18}
                height="21"
                rx="6"
                fill="rgba(8, 13, 25, 0.88)"
                stroke="rgba(251, 191, 36, 0.45)"
                strokeWidth="0.9"
              />
              <text
                x="6"
                y="2"
                fill="#fef3c7"
                fontSize="11"
                fontWeight="600"
                style={{ fontFamily: 'Noto Sans KR, sans-serif' }}
              >
                {pt.label}
              </text>
            </g>
          </g>
        ))}

        {/* Active Historical Event Markers + Live Floating World Event Chips */}
        {projectedEvents.map(({ ev, x, y, showChip }) => {
          const cat = CATEGORY_META[ev.category];
          const isSelected = ev.id === selectedEventId;
          const isKorea = ev.region === 'korea';
          const baseR = ev.importance === 3 ? 6.5 : 5;
          const shortTitle = ev.title.split('—')[0].trim().slice(0, 17);

          return (
            <g
              key={ev.id}
              transform={`translate(${x}, ${y})`}
              className="cursor-pointer"
              onMouseEnter={() => setHoverEvent({ ev, x, y })}
              onMouseLeave={() => setHoverEvent(null)}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEvent(ev);
              }}
            >
              <circle
                r={isSelected ? 19 : ev.importance === 3 ? 14 : 9.5}
                fill={cat.color}
                opacity={isSelected ? 0.36 : 0.2}
              />
              {isSelected && (
                <circle
                  r="23"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  opacity="0.9"
                />
              )}
              {isKorea && (
                <circle
                  r={baseR + 3.2}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.4"
                  opacity="0.9"
                />
              )}
              <circle
                r={isSelected ? baseR + 1.5 : baseR}
                fill={cat.color}
                stroke="#ffffff"
                strokeWidth={isSelected ? 2.2 : 1.5}
              />

              {/* Compact Event Title Chip visible even when zoomed out! */}
              {showChip && (
                <g transform="translate(11, -10)">
                  <rect
                    x="0"
                    y="0"
                    width={shortTitle.length * 8.6 + 22}
                    height="20"
                    rx="6"
                    fill="rgba(7, 12, 24, 0.86)"
                    stroke={isKorea ? 'rgba(251, 191, 36, 0.55)' : hexToRgba(cat.color, 0.55)}
                    strokeWidth="0.9"
                  />
                  <text
                    x="7"
                    y="13"
                    fill={isKorea ? '#fef08a' : '#f1f5f9'}
                    fontSize="10"
                    fontWeight="600"
                    style={{ fontFamily: 'Noto Sans KR, sans-serif' }}
                  >
                    {isKorea ? '🇰🇷 ' : ''}
                    {shortTitle}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Active Animated War / Revolution / Campaign Action Pills */}
        {projectedActionLabels.map(({ act, x, y }) => {
          if (x < 30 || x > size.width - 390 || y < 80 || y > size.height - 160) return null;
          const labelW = Math.min(250, act.label.length * 8.6 + 20);
          return (
            <g
              key={act.id}
              transform={`translate(${x - labelW / 2}, ${y - 26})`}
              className="pointer-events-none"
            >
              <rect
                x="0"
                y="0"
                width={labelW}
                height="22"
                rx="11"
                fill="rgba(9, 13, 26, 0.9)"
                stroke={act.color}
                strokeWidth="1.2"
              />
              <text
                x={labelW / 2}
                y="14"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="10"
                fontWeight="700"
                style={{ fontFamily: 'Noto Sans KR, sans-serif' }}
              >
                {act.label.slice(0, 26)}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Live Action News Ticker Banner (Docked cleanly above the Timeline Dock!) */}
      {mode === 'history' && activeActions.length > 0 && (
        <div className="pointer-events-none fixed left-1/2 -translate-x-1/2 bottom-[206px] z-30 max-w-2xl px-3 hidden sm:flex items-center gap-2">
          <div className="atlas-glass rounded-full px-4 py-1.5 flex items-center gap-2.5 border border-rose-400/40 shadow-2xl">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping shrink-0" />
            <span className="text-[11px] font-bold text-white truncate max-w-[480px]">
              {activeActions.map((a) => a.label).join('  ·  ')}
            </span>
          </div>
        </div>
      )}

      {/* Hover Tooltip */}
      {hoverEvent ? (
        <div
          className="pointer-events-none fixed z-30 atlas-glass rounded-xl px-3.5 py-2.5 max-w-[280px] shadow-2xl border border-cyan-400/30"
          style={{
            left: Math.min(size.width - 295, hoverEvent.x + 16),
            top: Math.max(75, hoverEvent.y - 54),
          }}
        >
          <div className="flex items-center gap-2 text-[11px] font-medium mb-1">
            <span
              className="px-1.5 py-0.5 rounded text-[10px] font-semibold"
              style={{
                color: CATEGORY_META[hoverEvent.ev.category].color,
                backgroundColor: CATEGORY_META[hoverEvent.ev.category].bg,
              }}
            >
              {CATEGORY_META[hoverEvent.ev.category].label}
            </span>
            {hoverEvent.ev.region === 'korea' && (
              <span className="text-amber-300 font-semibold">🇰🇷 한국사</span>
            )}
            <span className="text-slate-400 font-mono-num ml-auto">
              {formatYear(hoverEvent.ev.year, hoverEvent.ev.month)}
            </span>
          </div>
          <div className="text-xs font-bold text-slate-50 leading-snug">{hoverEvent.ev.title}</div>
          <div className="text-[11px] text-slate-400 mt-1">{hoverEvent.ev.locationName} · 클릭하여 자세히 보기</div>
        </div>
      ) : hoverPolity ? (
        <div
          className="pointer-events-none fixed z-30 atlas-glass-soft rounded-lg px-3 py-1.5 shadow-xl border border-slate-400/20"
          style={{
            left: Math.min(size.width - 240, hoverPolity.x + 14),
            top: Math.max(75, hoverPolity.y - 36),
          }}
        >
          <div className="text-xs font-bold text-slate-100">{hoverPolity.nameKo}</div>
          <div className="text-[10px] text-slate-400">
            {hoverPolity.isRecognized ? `${hoverPolity.rawName} · ` : ''}클릭하여 이 시대 국가·역사 흐름 보기
          </div>
        </div>
      ) : null}

      {/* Bottom-Left Zoom Controls & High-Res Detail Badge */}
      <div className="absolute left-4 bottom-[154px] md:bottom-[142px] z-20 flex flex-col gap-2">
        <div className="atlas-glass rounded-xl p-1 flex flex-col gap-1">
          <button
            onClick={() => handleZoomBy(1.55)}
            title="확대 (+)"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-300 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleZoomBy(0.65)}
            title="축소 (-)"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-300 transition cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="h-px bg-slate-700/60 mx-1" />
          <button
            onClick={handleResetZoom}
            title="전 세계 보기 초기화"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-200 hover:bg-cyan-500/20 hover:text-cyan-300 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="atlas-glass-soft rounded-lg px-2 py-1 text-[10px] font-mono-num text-slate-300 text-center flex flex-col items-center gap-0.5">
          <span className="flex items-center gap-1">
            <Compass className="w-3 h-3 text-cyan-400" />
            {transform.k.toFixed(1)}x
          </span>
          {transform.k >= 2.8 && (
            <span className="text-[9px] text-emerald-300 font-sans font-semibold">정밀 지도</span>
          )}
        </div>
      </div>
    </div>
  );
};
