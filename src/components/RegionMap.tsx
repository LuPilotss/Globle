import { useEffect, useMemo, useRef, useState } from 'react';
import { geoContains, geoMercator, geoPath } from 'd3-geo';
import type { FeatureCollection, Geometry } from 'geojson';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import {
  destinationPoint,
  directionArrow,
  formatDistance,
  shadeHexColor,
} from '../lib/geo';
import type { ThemeDefinition } from '../lib/settings';
import type { DistanceUnit } from '../types/game';
import type {
  CityMetadata,
  RegionFeature,
  SubGuessRecord,
} from '../types/packs';

interface RegionMapProps {
  mode: 'regions' | 'cities';
  regions: RegionFeature[];
  /** Active region when playing cities mode. */
  activeRegion?: RegionFeature | null;
  /** Playable cities when playing cities mode. */
  cities?: CityMetadata[];
  guesses: SubGuessRecord[];
  /** Coordinate [lon, lat] to briefly highlight or center on. */
  focusCoords: [number, number] | null;
  revealedTargetId: string | null;
  allowClickGuess: boolean;
  theme: ThemeDefinition;
  distanceUnit: DistanceUnit;
  onSelectRegion?: (region: RegionFeature) => void;
  onSelectCity?: (city: CityMetadata) => void;
}

const MIN_ZOOM = 0.85;
const MAX_ZOOM = 6;

export function RegionMap({
  mode,
  regions,
  activeRegion = null,
  cities = [],
  guesses,
  focusCoords,
  revealedTargetId,
  allowClickGuess,
  theme,
  distanceUnit,
  onSelectRegion,
  onSelectCity,
}: RegionMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ width: 520, height: 520 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<[number, number]>([0, 0]);
  const [hoveredInfo, setHoveredInfo] = useState<{
    x: number;
    y: number;
    label: string;
    detail?: string;
    color?: string;
  } | null>(null);

  const hoveredIdRef = useRef<string | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startPan: [number, number];
  } | null>(null);

  const guessById = useMemo(() => {
    const m = new Map<string, SubGuessRecord>();
    for (const g of guesses) m.set(g.id, g);
    return m;
  }, [guesses]);

  const regionsById = useMemo(() => {
    const m = new Map<string, RegionFeature>();
    for (const r of regions) m.set(r.id, r);
    return m;
  }, [regions]);

  const citiesById = useMemo(() => {
    const m = new Map<string, CityMetadata>();
    for (const c of cities) m.set(c.id, c);
    return m;
  }, [cities]);

  // Reset pan & zoom when switching between regions or choosing a new region for cities.
  useEffect(() => {
    setZoom(1);
    setPan([0, 0]);
    hoveredIdRef.current = null;
    setHoveredInfo(null);
  }, [mode, activeRegion?.id]);

  // Responsive container sizing.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build fitted Mercator projection with interactive pan & zoom applied cleanly.
  const projection = useMemo(() => {
    const pad = Math.round(Math.min(size.width, size.height) * 0.08);
    const fitTarget: FeatureCollection<Geometry> = {
      type: 'FeatureCollection',
      features:
        mode === 'cities' && activeRegion
          ? [activeRegion.feature]
          : regions.map((r) => r.feature),
    };

    const base = geoMercator().fitExtent(
      [
        [pad, pad],
        [Math.max(pad + 10, size.width - pad), Math.max(pad + 10, size.height - pad)],
      ],
      fitTarget,
    );

    const baseScale = base.scale();
    const [baseTx, baseTy] = base.translate();
    const cx = size.width / 2;
    const cy = size.height / 2;

    return geoMercator()
      .scale(baseScale * zoom)
      .translate([
        cx + (baseTx - cx) * zoom + pan[0],
        cy + (baseTy - cy) * zoom + pan[1],
      ]);
  }, [activeRegion, mode, pan, regions, size.height, size.width, zoom]);

  // Render crisp map canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = theme.globe;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = size;
    if (
      canvas.width !== Math.round(width * dpr) ||
      canvas.height !== Math.round(height * dpr)
    ) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Subtle rich sea background gradient matching theme
    const sea = ctx.createRadialGradient(
      width * 0.35,
      height * 0.3,
      Math.min(width, height) * 0.08,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78,
    );
    sea.addColorStop(0, palette.oceanInner);
    sea.addColorStop(0.55, palette.oceanMid);
    sea.addColorStop(1, palette.oceanOuter);
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, width, height);

    const path = geoPath(projection, ctx);
    const boundsPath = geoPath(projection);

    // Base regions layer
    for (const region of regions) {
      const isFocused = mode === 'cities' && activeRegion?.id === region.id;
      ctx.beginPath();
      path(region.feature);

      if (mode === 'cities' && !isFocused) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      } else {
        ctx.fillStyle = palette.landFill;
        ctx.fill();
        ctx.strokeStyle = palette.landStroke;
        ctx.lineWidth = isFocused ? 1.8 : 0.9;
        ctx.stroke();
      }
    }

    // Regions mode: hover highlight, guessed directional shadows, revealed target
    if (mode === 'regions') {
      if (
        allowClickGuess &&
        hoveredIdRef.current &&
        !guessById.has(hoveredIdRef.current)
      ) {
        const hovered = regionsById.get(hoveredIdRef.current);
        if (hovered) {
          ctx.beginPath();
          path(hovered.feature);
          ctx.fillStyle = palette.landHoverFill;
          ctx.fill();
          ctx.strokeStyle = palette.landHoverStroke;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      for (const guess of guesses) {
        if (!guess.feature) continue;
        ctx.beginPath();
        path(guess.feature);

        let fillStyle: string | CanvasGradient = guess.color;
        if (!guess.isCorrect) {
          const pFrom = projection(guess.coords);
          const pTo = projection(
            destinationPoint(guess.coords, guess.bearingDeg, 60),
          );
          if (pFrom && pTo) {
            const dx = pTo[0] - pFrom[0];
            const dy = pTo[1] - pFrom[1];
            const len = Math.hypot(dx, dy);
            if (len > 0.001) {
              const ux = dx / len;
              const uy = dy / len;
              const [[x0, y0], [x1, y1]] = boundsPath.bounds(guess.feature);
              const bw = x1 - x0;
              const bh = y1 - y0;
              if (Number.isFinite(bw) && Number.isFinite(bh)) {
                const bCx = (x0 + x1) / 2;
                const bCy = (y0 + y1) / 2;
                const halfSpan = Math.max(
                  10,
                  (Math.abs(ux) * bw + Math.abs(uy) * bh) * 0.5,
                );
                const grad = ctx.createLinearGradient(
                  bCx - ux * halfSpan,
                  bCy - uy * halfSpan,
                  bCx + ux * halfSpan,
                  bCy + uy * halfSpan,
                );
                grad.addColorStop(0, shadeHexColor(guess.color, 0.55));
                grad.addColorStop(0.5, guess.color);
                grad.addColorStop(1, shadeHexColor(guess.color, -0.46));
                fillStyle = grad;
              }
            }
          }
        }

        ctx.fillStyle = fillStyle;
        ctx.fill();
        ctx.strokeStyle = guess.isCorrect
          ? palette.correctStroke
          : guess.isBordering
            ? '#ffffff'
            : 'rgba(15, 23, 42, 0.72)';
        ctx.lineWidth = guess.isCorrect ? 2.4 : guess.isBordering ? 2 : 1.1;
        ctx.stroke();
      }

      if (revealedTargetId && !guessById.has(revealedTargetId)) {
        const revealed = regionsById.get(revealedTargetId);
        if (revealed) {
          ctx.beginPath();
          path(revealed.feature);
          ctx.fillStyle = palette.revealedFill;
          ctx.fill();
          ctx.strokeStyle = palette.revealedStroke;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }

    // Cities mode: subtle unguessed pins in Easy mode + vibrant guessed markers with directional pointer
    if (mode === 'cities') {
      if (allowClickGuess) {
        const dense = cities.length > 100;
        const baseDotR = dense ? Math.min(3.6, 1.85 + zoom * 0.35) : 4.2;
        for (const city of cities) {
          if (guessById.has(city.id)) continue;
          const pt = projection(city.coords);
          if (!pt) continue;
          const isHovered = hoveredIdRef.current === city.id;
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], isHovered ? 6 : baseDotR, 0, Math.PI * 2);
          ctx.fillStyle = isHovered
            ? '#ffffff'
            : dense
              ? 'rgba(255, 255, 255, 0.48)'
              : 'rgba(255, 255, 255, 0.62)';
          ctx.fill();
          if (!dense || isHovered || zoom >= 2.2) {
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
            ctx.lineWidth = isHovered ? 1.8 : 0.7;
            ctx.stroke();
          }
        }
      }

      // Draw guessed city markers with directional arrow wedge
      for (const guess of guesses) {
        const pt = projection(guess.coords);
        if (!pt) continue;
        const [px, py] = pt;

        // Directional arrow line toward mystery city
        if (!guess.isCorrect) {
          const dest = projection(
            destinationPoint(guess.coords, guess.bearingDeg, 18),
          );
          if (dest) {
            const dx = dest[0] - px;
            const dy = dest[1] - py;
            const len = Math.hypot(dx, dy);
            if (len > 0.001) {
              const ux = dx / len;
              const uy = dy / len;
              const tipX = px + ux * 18;
              const tipY = py + uy * 18;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(tipX, tipY);
              ctx.strokeStyle = shadeHexColor(guess.color, -0.35);
              ctx.lineWidth = 3;
              ctx.lineCap = 'round';
              ctx.stroke();

              // Small arrowhead
              ctx.beginPath();
              ctx.moveTo(tipX, tipY);
              ctx.lineTo(
                tipX - ux * 6 + uy * 4,
                tipY - uy * 6 - ux * 4,
              );
              ctx.lineTo(
                tipX - ux * 6 - uy * 4,
                tipY - uy * 6 + ux * 4,
              );
              ctx.closePath();
              ctx.fillStyle = shadeHexColor(guess.color, -0.4);
              ctx.fill();
            }
          }
        }

        ctx.beginPath();
        ctx.arc(px, py, guess.isCorrect ? 9 : 7.5, 0, Math.PI * 2);
        ctx.fillStyle = guess.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Crisp city label next to marker
        ctx.font = '700 11px Inter, system-ui, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.strokeText(guess.name, px + 11, py - 10);
        ctx.fillStyle = '#0f172a';
        ctx.fillText(guess.name, px + 11, py - 10);
      }

      if (revealedTargetId && !guessById.has(revealedTargetId)) {
        const revealed = citiesById.get(revealedTargetId);
        const pt = revealed ? projection(revealed.coords) : null;
        if (revealed && pt) {
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 9.5, 0, Math.PI * 2);
          ctx.fillStyle = palette.revealedFill;
          ctx.fill();
          ctx.strokeStyle = palette.revealedStroke;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.font = '800 12px Inter, system-ui, sans-serif';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
          ctx.strokeText(revealed.name, pt[0] + 12, pt[1] - 10);
          ctx.fillStyle = '#0f172a';
          ctx.fillText(revealed.name, pt[0] + 12, pt[1] - 10);
        }
      }
    }

    // Subtle focus halo on latest guess
    if (focusCoords) {
      const pt = projection(focusCoords);
      if (pt) {
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], mode === 'cities' ? 14 : 9, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }, [
    activeRegion,
    allowClickGuess,
    cities,
    citiesById,
    focusCoords,
    guessById,
    guesses,
    mode,
    projection,
    regions,
    regionsById,
    revealedTargetId,
    size,
    theme,
    zoom,
  ]);

  const hitTest = (
    clientX: number,
    clientY: number,
  ): { id: string; name: string; kind: 'region' | 'city' } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (mode === 'cities') {
      let best: { city: CityMetadata; dist: number } | null = null;
      const list = allowClickGuess
        ? cities
        : cities.filter((c) => guessById.has(c.id) || c.id === revealedTargetId);
      for (const city of list) {
        const pt = projection(city.coords);
        if (!pt) continue;
        const d = Math.hypot(x - pt[0], y - pt[1]);
        if (d <= 14 && (!best || d < best.dist)) {
          best = { city, dist: d };
        }
      }
      return best
        ? { id: best.city.id, name: best.city.name, kind: 'city' }
        : null;
    }

    const coords = projection.invert?.([x, y]);
    if (!coords) return null;
    const list = allowClickGuess
      ? regions
      : regions.filter((r) => guessById.has(r.id) || r.id === revealedTargetId);
    for (const region of list) {
      if (geoContains(region.feature, coords)) {
        return { id: region.id, name: region.name, kind: 'region' };
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPan: [...pan],
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (drag && drag.active && drag.pointerId === e.pointerId) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      setPan([drag.startPan[0] + dx, drag.startPan[1] + dy]);
      setHoveredInfo(null);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const hit = hitTest(e.clientX, e.clientY);
    hoveredIdRef.current = hit ? hit.id : null;

    if (!hit) {
      setHoveredInfo(null);
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const guessed = guessById.get(hit.id);

    if (guessed) {
      setHoveredInfo({
        x,
        y,
        label: hit.name,
        detail: guessed.isCorrect
          ? 'Found it!'
          : guessed.isBordering
            ? `Bordering · ${directionArrow(guessed.direction)} ${guessed.direction}`
            : `${formatDistance(guessed.distanceKm, distanceUnit)} · ${directionArrow(guessed.direction)} ${guessed.direction}`,
        color: guessed.color,
      });
    } else if (revealedTargetId === hit.id) {
      setHoveredInfo({
        x,
        y,
        label: hit.name,
        detail: 'Mystery location',
        color: theme.globe.revealedFill,
      });
    } else if (allowClickGuess) {
      setHoveredInfo({
        x,
        y,
        label: 'Click to guess',
        detail: mode === 'cities' ? 'Easy mode pin' : 'Easy mode',
      });
    } else {
      setHoveredInfo(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (!drag.moved && allowClickGuess) {
      const hit = hitTest(e.clientX, e.clientY);
      if (hit && !guessById.has(hit.id)) {
        if (hit.kind === 'region' && onSelectRegion) {
          const region = regionsById.get(hit.id);
          if (region) onSelectRegion(region);
        } else if (hit.kind === 'city' && onSelectCity) {
          const city = citiesById.get(hit.id);
          if (city) onSelectCity(city);
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    setZoom((z) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z * factor)));
  };

  const resetView = () => {
    setZoom(1);
    setPan([0, 0]);
  };

  return (
    <div ref={containerRef} className="globe-stage region-map-stage">
      <canvas
        ref={canvasRef}
        className="globe-canvas region-map-canvas"
        style={{ width: size.width, height: size.height }}
        aria-label={
          mode === 'cities' && activeRegion
            ? `Interactive map of ${activeRegion.name} cities`
            : 'Interactive map of Italian regions'
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          hoveredIdRef.current = null;
          setHoveredInfo(null);
        }}
        onWheel={handleWheel}
      />

      {hoveredInfo && (
        <div
          className="globe-tooltip"
          style={{
            left: Math.min(Math.max(hoveredInfo.x, 76), size.width - 76),
            top: Math.max(hoveredInfo.y - 14, 42),
          }}
        >
          <span className="globe-tooltip-title">
            {hoveredInfo.color && (
              <span
                className="globe-tooltip-dot"
                style={{ backgroundColor: hoveredInfo.color }}
              />
            )}
            {hoveredInfo.label}
          </span>
          {hoveredInfo.detail && (
            <span className="globe-tooltip-detail">{hoveredInfo.detail}</span>
          )}
        </div>
      )}

      <div className="globe-controls" aria-label="Map zoom controls">
        <button
          type="button"
          className="icon-btn"
          aria-label="Zoom in"
          onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z * 1.3))}
        >
          <Plus size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Zoom out"
          onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z / 1.3))}
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Reset map view"
          onClick={resetView}
        >
          <RotateCcw size={15} />
        </button>
      </div>
    </div>
  );
}
