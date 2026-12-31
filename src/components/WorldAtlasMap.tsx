import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { geoNaturalEarth1, geoPath, geoGraticule10, geoInterpolate } from 'd3-geo';
import { zoom as d3Zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom';
import { select } from 'd3-selection';
import 'd3-transition';
import { easeCubicInOut } from 'd3-ease';
import type { FeatureCollection } from 'geojson';
import { Plus, Minus, RotateCcw, Compass } from 'lucide-react';
import type { HistoricalEvent, PrologueStage } from '../types/history';
import type { PolityFeature, PolityFeatureCollection } from '../services/mapLoader';
import { findPolityAtPoint } from '../services/mapLoader';
import { resolvePolityDisplay } from '../data/polities';
import { CATEGORY_META, formatYear } from '../data/events';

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
  polities: PolityFeatureCollection | null;
  activeEvents: HistoricalEvent[];
  selectedEventId: string | null;
  selectedPolityName: string | null;
  clickedCoord: { lng: number; lat: number } | null;
  cameraTarget: CameraTarget | null;
  onSelectEvent: (ev: HistoricalEvent) => void;
  onMapLocationClick: (lng: number, lat: number, polity: PolityFeature | null) => void;
  onProloguePointClick?: (point: { lat: number; lng: number; label: string; detail: string }) => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Precompute static star positions for cosmic dark-atlas atmosphere
const STARS = Array.from({ length: 110 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
  return {
    x: s1 - Math.floor(s1),
    y: s2 - Math.floor(s2),
    r: (i % 3 === 0 ? 1.4 : 0.85),
    a: 0.2 + (i % 5) * 0.12,
  };
});

export const WorldAtlasMap: React.FC<WorldAtlasMapProps> = ({
  mode,
  prologueStage,
  currentYear,
  baseLand,
  polities,
  activeEvents,
  selectedEventId,
  selectedPolityName,
  clickedCoord,
  cameraTarget,
  onSelectEvent,
  onMapLocationClick,
  onProloguePointClick,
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

  // Measure viewport container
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

  // Natural Earth projection fitted comfortably inside viewport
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

  // Setup d3-zoom on the top interaction SVG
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
      });

    zoomBehaviorRef.current = zb;
    const sel = select(svgEl);
    sel.call(zb).on('dblclick.zoom', null);

    return () => {
      sel.on('.zoom', null);
    };
  }, [size.width, size.height]);

  // Smooth camera flyTo whenever cameraTarget updates
  useEffect(() => {
    if (!cameraTarget || !interactionRef.current || !zoomBehaviorRef.current) return;
    const pt = projection([cameraTarget.lng, cameraTarget.lat]);
    if (!pt) return;

    const k = Math.max(1, Math.min(18, cameraTarget.zoom));
    const tx = size.width * 0.46 - pt[0] * k;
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

  // Precompute label anchor info per snapshot so canvas draws at 60fps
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
        area,
        centroid,
        boxW,
        boxH,
      };
    });
  }, [polities, projection, currentYear]);

  // Canvas Renderer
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

      // Subtle starfield
      for (const s of STARS) {
        ctx.fillStyle = `rgba(186, 230, 253, ${s.a * (0.7 + 0.3 * Math.sin(phase + s.x * 10))})`;
        ctx.beginPath();
        ctx.arc(s.x * size.width, s.y * size.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Apply d3 zoom transform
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
      if (mode === 'prologue' && prologueStage?.visualMode === 'bigbang') {
        oceanGrad.addColorStop(0, '#1e1038');
        oceanGrad.addColorStop(0.6, '#0b0a1f');
        oceanGrad.addColorStop(1, '#040510');
      } else if (mode === 'prologue' && prologueStage?.visualMode === 'earth') {
        oceanGrad.addColorStop(0, '#2a120a');
        oceanGrad.addColorStop(0.55, '#110c17');
        oceanGrad.addColorStop(1, '#050814');
      } else {
        oceanGrad.addColorStop(0, '#0d1f3a');
        oceanGrad.addColorStop(0.65, '#081427');
        oceanGrad.addColorStop(1, '#050b18');
      }
      ctx.fillStyle = oceanGrad;
      ctx.fill();

      // Subtle glowing ocean rim
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1.2 / t.k;
      ctx.stroke();

      // 3. Graticule
      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.075)';
      ctx.lineWidth = 0.65 / t.k;
      ctx.stroke();

      // 4. Base Landmasses (Natural Earth 50m)
      if (baseLand) {
        ctx.beginPath();
        path(baseLand);
        if (mode === 'prologue' && prologueStage?.visualMode === 'bigbang') {
          ctx.fillStyle = 'rgba(30, 41, 59, 0.16)';
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.18)';
        } else if (mode === 'prologue' && prologueStage?.visualMode === 'earth') {
          ctx.fillStyle = 'rgba(124, 45, 18, 0.36)';
          ctx.strokeStyle = 'rgba(251, 146, 60, 0.32)';
        } else if (mode === 'prologue' && prologueStage?.visualMode === 'pangaea') {
          ctx.fillStyle = 'rgba(113, 63, 18, 0.35)';
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
        } else {
          ctx.fillStyle = '#111d33';
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        }
        ctx.fill();
        ctx.lineWidth = 0.7 / t.k;
        ctx.stroke();
      }

      // 5A. Prologue Cinematic Visuals
      if (mode === 'prologue' && prologueStage) {
        const vm = prologueStage.visualMode;

        if (vm === 'bigbang') {
          const c = projection([0, 15]);
          if (c) {
            for (let r = 1; r <= 5; r++) {
              const rad = ((phase * 32 + r * 55) % 280) / Math.sqrt(t.k);
              const alpha = Math.max(0, 1 - rad / 280) * 0.45;
              ctx.beginPath();
              ctx.arc(c[0], c[1], rad, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(192, 132, 252, ${alpha})`;
              ctx.lineWidth = 2 / t.k;
              ctx.stroke();
            }
            const glow = ctx.createRadialGradient(c[0], c[1], 2, c[0], c[1], 95);
            glow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
            glow.addColorStop(0.25, 'rgba(192, 132, 252, 0.65)');
            glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(c[0], c[1], 95, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (vm === 'dinosaurs') {
          // Chicxulub impact shockwave
          const impact = projection([-89.5, 21.4]);
          if (impact) {
            for (let r = 1; r <= 4; r++) {
              const rad = ((phase * 28 + r * 36) % 150) / Math.sqrt(t.k);
              ctx.beginPath();
              ctx.arc(impact[0], impact[1], rad, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(248, 113, 113, ${Math.max(0, 1 - rad / 150) * 0.65})`;
              ctx.lineWidth = 2 / t.k;
              ctx.stroke();
            }
          }
        } else if (vm === 'migration' && prologueStage.arcs) {
          // Glowing Out of Africa geodesic routes
          for (const arc of prologueStage.arcs) {
            const interp = geoInterpolate(arc.from, arc.to);
            const steps = 28;
            ctx.beginPath();
            for (let i = 0; i <= steps; i++) {
              const p = projection(interp(i / steps));
              if (!p) continue;
              if (i === 0) ctx.moveTo(p[0], p[1]);
              else ctx.lineTo(p[0], p[1]);
            }
            ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
            ctx.lineWidth = 2.2 / t.k;
            ctx.setLineDash([6 / t.k, 4 / t.k]);
            ctx.lineDashOffset = -(phase * 14) / t.k;
            ctx.stroke();
            ctx.setLineDash([]);

            // Moving pulse head along route
            const pulseT = (phase * 0.25) % 1;
            const head = projection(interp(pulseT));
            if (head) {
              ctx.beginPath();
              ctx.arc(head[0], head[1], 3.5 / t.k, 0, Math.PI * 2);
              ctx.fillStyle = '#e0f2fe';
              ctx.fill();
            }
          }
        } else if (vm === 'neolithic') {
          const cradles: [number, number][] = [
            [40, 35], // Fertile Crescent
            [115, 33], // China
            [127.3, 37.5], // Korea
            [70, 27], // Indus
            [-98, 19], // Mesoamerica
          ];
          for (const pt of cradles) {
            const p = projection(pt);
            if (!p) continue;
            const g = ctx.createRadialGradient(p[0], p[1], 1, p[0], p[1], 42 / Math.sqrt(t.k));
            g.addColorStop(0, 'rgba(52, 211, 153, 0.65)');
            g.addColorStop(1, 'rgba(52, 211, 153, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p[0], p[1], 42 / Math.sqrt(t.k), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5B. Historical Polities (Civilization Mode)
      if (mode === 'history' && polityRenderCache.length > 0) {
        const hoveredRaw = hoverPolity?.rawName || null;

        for (const item of polityRenderCache) {
          const isHovered = hoveredRaw !== null && item.rawName === hoveredRaw;
          const isSelected = selectedPolityName !== null && item.rawName === selectedPolityName;

          ctx.beginPath();
          path(item.feature);

          const fillAlpha = isSelected ? 0.62 : isHovered ? 0.52 : item.isMajor ? 0.34 : 0.24;
          ctx.fillStyle = hexToRgba(item.color, fillAlpha);
          ctx.fill();

          ctx.strokeStyle = isSelected
            ? '#ffffff'
            : isHovered
            ? '#e0f2fe'
            : hexToRgba(item.color, item.isMajor ? 0.78 : 0.45);
          ctx.lineWidth = (isSelected ? 2.1 : isHovered ? 1.5 : 0.85) / t.k;
          ctx.stroke();
        }

        // Draw smart polity labels (only for polities large enough at current zoom)
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const placedBoxes: { x0: number; y0: number; x1: number; y1: number }[] = [];

        // Prioritize major empires & larger areas
        const labelCandidates = [...polityRenderCache].sort((a, b) => {
          const scoreA = a.area * (a.isMajor ? 2.4 : 1);
          const scoreB = b.area * (b.isMajor ? 2.4 : 1);
          return scoreB - scoreA;
        });

        for (const item of labelCandidates) {
          const screenW = item.boxW * t.k;
          const screenH = item.boxH * t.k;
          const minDim = item.isMajor ? (t.k >= 5 ? 10 : 24) : 44;
          const minH = item.isMajor ? (t.k >= 5 ? 8 : 14) : 14;
          if (screenW < minDim || screenH < minH) continue;
          if (!Number.isFinite(item.centroid[0]) || !Number.isFinite(item.centroid[1])) continue;

          // Skip generic prehistoric phrases unless zoomed in very closely
          const lowerRaw = item.rawName.toLowerCase();
          if (
            t.k < 3.5 &&
            (lowerRaw.includes('hunter') ||
              lowerRaw.includes('gatherer') ||
              lowerRaw.includes('foraging'))
          ) {
            continue;
          }

          const fontSize = Math.max(8.5, Math.min(13.5, 9.5 + Math.log2(t.k + 1) * 1.1)) / t.k;
          const label = item.nameKo.length > 14 ? item.nameKo.slice(0, 13) + '…' : item.nameKo;
          const estHalfW = (label.length * fontSize * 0.55) / 2 + 4 / t.k;
          const estHalfH = fontSize * 0.7;

          const cx = item.centroid[0];
          const cy = item.centroid[1];

          // Collision check so labels never overlap messily
          let overlaps = false;
          for (const b of placedBoxes) {
            if (cx - estHalfW < b.x1 && cx + estHalfW > b.x0 && cy - estHalfH < b.y1 && cy + estHalfH > b.y0) {
              overlaps = true;
              break;
            }
          }
          if (overlaps) continue;
          placedBoxes.push({ x0: cx - estHalfW, y0: cy - estHalfH, x1: cx + estHalfW, y1: cy + estHalfH });

          ctx.font = `600 ${fontSize}px "Noto Sans KR", sans-serif`;
          ctx.lineWidth = 2.6 / t.k;
          ctx.strokeStyle = 'rgba(4, 8, 18, 0.88)';
          ctx.strokeText(label, cx, cy);
          ctx.fillStyle = item.isMajor ? 'rgba(241, 245, 249, 0.94)' : 'rgba(203, 213, 225, 0.78)';
          ctx.fillText(label, cx, cy);
        }
      }

      ctx.restore();
    },
    [size, projection, graticule, baseLand, mode, prologueStage, polityRenderCache, hoverPolity, selectedPolityName]
  );

  // Redraw immediately on state/transform changes
  useEffect(() => {
    drawCanvas(animPhaseRef.current);
  }, [drawCanvas, transform]);

  // Animate canvas smoothly only during prologue cinematic modes
  useEffect(() => {
    if (mode !== 'prologue') return;
    let rafId = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      animPhaseRef.current += dt;
      drawCanvas(animPhaseRef.current);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [mode, drawCanvas]);

  // Convert screen coordinates inside SVG to [lng, lat]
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

  // Throttled hover hit-test for polities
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

  // Compute screen coordinates for markers
  const projectedEvents = useMemo(() => {
    if (mode !== 'history') return [];
    return activeEvents
      .map((ev) => {
        const p = projection([ev.lng, ev.lat]);
        if (!p) return null;
        return {
          ev,
          x: p[0] * transform.k + transform.x,
          y: p[1] * transform.k + transform.y,
        };
      })
      .filter((x): x is { ev: HistoricalEvent; x: number; y: number } => x !== null);
  }, [mode, activeEvents, projection, transform]);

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
      {/* High-DPI Atlas Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />

      {/* Interactive SVG Layer (Zoom, Pan, Clicks & Glowing Event Markers) */}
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
        {/* Clicked Location Glowing Pin */}
        {clickedScreenPos && (
          <g
            transform={`translate(${clickedScreenPos.x}, ${clickedScreenPos.y})`}
            className="pointer-events-none"
          >
            <circle r="16" fill="rgba(56, 189, 248, 0.16)" stroke="#38bdf8" strokeWidth="1.5" />
            <circle r="5" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
            <line x1="-22" y1="0" x2="-9" y2="0" stroke="#38bdf8" strokeWidth="1.2" opacity="0.8" />
            <line x1="9" y1="0" x2="22" y2="0" stroke="#38bdf8" strokeWidth="1.2" opacity="0.8" />
            <line x1="0" y1="-22" x2="0" y2="-9" stroke="#38bdf8" strokeWidth="1.2" opacity="0.8" />
            <line x1="0" y1="9" x2="0" y2="22" stroke="#38bdf8" strokeWidth="1.2" opacity="0.8" />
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
              fill={prologueStage?.accentColor || '#a855f7'}
              opacity="0.22"
              className="animate-pulse"
            />
            <circle
              r="5.5"
              fill={prologueStage?.accentColor || '#a855f7'}
              stroke="#ffffff"
              strokeWidth="1.8"
            />
            <g transform="translate(10, -4)">
              <rect
                x="-2"
                y="-11"
                width={pt.label.length * 10.5 + 16}
                height="20"
                rx="6"
                fill="rgba(8, 13, 25, 0.85)"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="0.8"
              />
              <text
                x="6"
                y="2"
                fill="#f8fafc"
                fontSize="11"
                fontWeight="600"
                style={{ fontFamily: 'Noto Sans KR, sans-serif' }}
              >
                {pt.label}
              </text>
            </g>
          </g>
        ))}

        {/* Active Historical Event Markers */}
        {projectedEvents.map(({ ev, x, y }) => {
          const cat = CATEGORY_META[ev.category];
          const isSelected = ev.id === selectedEventId;
          const isKorea = ev.region === 'korea';
          const baseR = ev.importance === 3 ? 6.5 : 5;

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
              {/* Outer pulse ring */}
              <circle
                r={isSelected ? 18 : ev.importance === 3 ? 13 : 9}
                fill={cat.color}
                opacity={isSelected ? 0.34 : 0.18}
              />
              {isSelected && (
                <circle
                  r="22"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  opacity="0.9"
                />
              )}
              {/* Korean history gold halo */}
              {isKorea && (
                <circle
                  r={baseR + 3.2}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.3"
                  opacity="0.85"
                />
              )}
              {/* Core dot */}
              <circle
                r={isSelected ? baseR + 1.5 : baseR}
                fill={cat.color}
                stroke="#ffffff"
                strokeWidth={isSelected ? 2.2 : 1.5}
              />
            </g>
          );
        })}
      </svg>

      {/* Hover Tooltip (Event takes priority over Polity) */}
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
            left: Math.min(size.width - 230, hoverPolity.x + 14),
            top: Math.max(75, hoverPolity.y - 36),
          }}
        >
          <div className="text-xs font-bold text-slate-100">{hoverPolity.nameKo}</div>
          <div className="text-[10px] text-slate-400">
            {hoverPolity.rawName} · 클릭하여 국가·역사 흐름 보기
          </div>
        </div>
      ) : null}

      {/* Bottom-Left Map Controls & Legend */}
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

        {/* Zoom Level Pill */}
        <div className="atlas-glass-soft rounded-lg px-2 py-1 text-[10px] font-mono-num text-slate-400 text-center flex items-center justify-center gap-1">
          <Compass className="w-3 h-3 text-cyan-400" />
          {transform.k.toFixed(1)}x
        </div>
      </div>
    </div>
  );
};
