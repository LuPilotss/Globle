import { useEffect, useMemo, useRef, useState } from 'react';
import {
  geoContains,
  geoGraticule10,
  geoOrthographic,
  geoPath,
} from 'd3-geo';
import type { Feature, Geometry } from 'geojson';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { directionArrow, formatDistance } from '../lib/geo';
import type { CountryFeature, GuessRecord } from '../types/game';

interface GlobeProps {
  allLandFeatures: Array<Feature<Geometry>>;
  countries: CountryFeature[];
  guesses: GuessRecord[];
  /** Country to smoothly rotate the globe to focus on (latest guess or revealed target). */
  focusCountry: CountryFeature | null;
  /** Optional target country highlighted when the player wins or gives up. */
  revealedTargetId: string | null;
  /** Optional callback when a user clicks an unguessed country on the globe. */
  onSelectCountry?: (country: CountryFeature) => void;
  /** Whether clicking countries submits a guess. */
  interactive: boolean;
}

const MIN_SCALE_FACTOR = 0.85;
const MAX_SCALE_FACTOR = 4.2;
const DRAG_SENSITIVITY = 0.32;

function clampLatitude(lat: number): number {
  return Math.max(-85, Math.min(85, lat));
}

function normalizeLonDelta(delta: number): number {
  let d = ((delta + 180) % 360 + 360) % 360 - 180;
  if (d === -180 && delta > 0) d = 180;
  return d;
}

export function Globe({
  allLandFeatures,
  countries,
  guesses,
  focusCountry,
  revealedTargetId,
  onSelectCountry,
  interactive,
}: GlobeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ width: 520, height: 520 });
  const [zoomFactor, setZoomFactor] = useState(1);
  const [hoveredInfo, setHoveredInfo] = useState<{
    x: number;
    y: number;
    label: string;
    detail?: string;
    color?: string;
  } | null>(null);

  const rotationRef = useRef<[number, number, number]>([-15, -25, 0]);
  const zoomRef = useRef(1);
  const targetRotationRef = useRef<[number, number] | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startRot: [number, number, number];
  } | null>(null);
  const drawRef = useRef<() => void>(() => {});
  const hoveredIdRef = useRef<string | null>(null);
  const focusPulseRef = useRef(0);

  const guessById = useMemo(() => {
    const map = new Map<string, GuessRecord>();
    for (const g of guesses) map.set(g.country.id, g);
    return map;
  }, [guesses]);

  const graticule = useMemo(() => geoGraticule10(), []);

  useEffect(() => {
    zoomRef.current = zoomFactor;
    drawRef.current();
  }, [zoomFactor]);

  // Resize observer so the globe stays crisp and centered across desktop and mobile.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build draw function and re-render whenever data or viewport size changes.
  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = size;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const baseRadius = Math.min(width, height) * 0.43;
      const radius = baseRadius * zoomRef.current;
      const cx = width / 2;
      const cy = height / 2;

      const projection = geoOrthographic()
        .scale(radius)
        .translate([cx, cy])
        .clipAngle(90)
        .rotate(rotationRef.current);

      const path = geoPath(projection, ctx);

      // Outer atmospheric glow
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.88, cx, cy, radius * 1.18);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
      glow.addColorStop(0.5, 'rgba(14, 165, 233, 0.12)');
      glow.addColorStop(1, 'rgba(7, 11, 20, 0)');
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // Deep ocean sphere with subtle sunlit specular shading
      const ocean = ctx.createRadialGradient(
        cx - radius * 0.32,
        cy - radius * 0.32,
        radius * 0.08,
        cx,
        cy,
        radius,
      );
      ocean.addColorStop(0, '#1e4e79');
      ocean.addColorStop(0.45, '#0f2c4c');
      ocean.addColorStop(1, '#08172b');
      ctx.beginPath();
      path({ type: 'Sphere' });
      ctx.fillStyle = ocean;
      ctx.fill();

      // Graticule grid
      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = 'rgba(148, 197, 255, 0.11)';
      ctx.lineWidth = 0.7;
      ctx.stroke();

      // Neutral base land layer (includes Antarctica & territories for realism)
      ctx.beginPath();
      for (const land of allLandFeatures) {
        path(land);
      }
      ctx.fillStyle = '#1f2e42';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 0.55;
      ctx.stroke();

      // Highlight hovered unguessed country lightly
      if (hoveredIdRef.current && !guessById.has(hoveredIdRef.current)) {
        const hoveredCountry = countries.find((c) => c.id === hoveredIdRef.current);
        if (hoveredCountry) {
          ctx.beginPath();
          path(hoveredCountry.feature);
          ctx.fillStyle = 'rgba(148, 197, 255, 0.25)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }

      // Guessed countries colored by geodesic proximity heat
      for (const guess of guesses) {
        ctx.beginPath();
        path(guess.country.feature);
        ctx.fillStyle = guess.color;
        ctx.fill();
        ctx.strokeStyle = guess.isCorrect
          ? '#a7f3d0'
          : guess.heat > 0.65
            ? 'rgba(255, 241, 242, 0.85)'
            : 'rgba(15, 23, 42, 0.75)';
        ctx.lineWidth = guess.isCorrect ? 1.8 : 0.9;
        ctx.stroke();
      }

      // Revealed target highlight if player gave up without guessing it
      if (revealedTargetId && !guessById.has(revealedTargetId)) {
        const target = countries.find((c) => c.id === revealedTargetId);
        if (target) {
          ctx.beginPath();
          path(target.feature);
          ctx.fillStyle = '#38bdf8';
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      // Pulsing focus ring on latest guessed country (or revealed target)
      if (focusCountry) {
        const projected = projection(focusCountry.centroid);
        if (projected) {
          const [px, py] = projected;
          // Ensure point is on the visible front hemisphere
          const distFromCenter = Math.hypot(px - cx, py - cy);
          if (distFromCenter < radius) {
            const pulse = focusPulseRef.current;
            const ringRadius = 6 + pulse * 14;
            ctx.beginPath();
            ctx.arc(px, py, ringRadius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - pulse) * 0.75})`;
            ctx.lineWidth = 1.8;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(px, py, 3.2, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
          }
        }
      }

      // Crisp sphere rim
      ctx.beginPath();
      path({ type: 'Sphere' });
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    };

    drawRef.current = draw;
    draw();
  }, [allLandFeatures, countries, focusCountry, graticule, guessById, guesses, revealedTargetId, size]);

  // Smooth fly-to animation when focusCountry changes
  useEffect(() => {
    if (!focusCountry) return;
    targetRotationRef.current = [
      -focusCountry.centroid[0],
      clampLatitude(-focusCountry.centroid[1]),
    ];

    const startTime = performance.now();
    const startRot: [number, number] = [rotationRef.current[0], rotationRef.current[1]];
    const dLon = normalizeLonDelta(targetRotationRef.current[0] - startRot[0]);
    const dLat = targetRotationRef.current[1] - startRot[1];
    const duration = 680;

    if (animFrameRef.current !== null) cancelAnimationFrame(animFrameRef.current);

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      rotationRef.current = [
        startRot[0] + dLon * eased,
        clampLatitude(startRot[1] + dLat * eased),
        0,
      ];
      focusPulseRef.current = (now % 1400) / 1400;
      drawRef.current();

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        targetRotationRef.current = null;
        focusPulseRef.current = 0;
        drawRef.current();
      }
    };

    animFrameRef.current = requestAnimationFrame(step);

    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [focusCountry]);

  const findCountryAtPoint = (clientX: number, clientY: number): CountryFeature | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const baseRadius = Math.min(size.width, size.height) * 0.43;
    const radius = baseRadius * zoomRef.current;
    const cx = size.width / 2;
    const cy = size.height / 2;

    if (Math.hypot(x - cx, y - cy) > radius) return null;

    const projection = geoOrthographic()
      .scale(radius)
      .translate([cx, cy])
      .clipAngle(90)
      .rotate(rotationRef.current);

    const coords = projection.invert?.([x, y]);
    if (!coords) return null;

    for (const country of countries) {
      if (geoContains(country.feature, coords)) {
        return country;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startRot: [...rotationRef.current],
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (drag && drag.active && drag.pointerId === e.pointerId) {
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 4) {
        drag.moved = true;
      }
      const scaleAdjust = 1 / Math.sqrt(zoomRef.current);
      rotationRef.current = [
        drag.startRot[0] + dx * DRAG_SENSITIVITY * scaleAdjust,
        clampLatitude(drag.startRot[1] - dy * DRAG_SENSITIVITY * scaleAdjust),
        0,
      ];
      setHoveredInfo(null);
      drawRef.current();
      return;
    }

    // Hover feedback when not dragging
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hit = findCountryAtPoint(e.clientX, e.clientY);
    const prevId = hoveredIdRef.current;
    hoveredIdRef.current = hit ? hit.id : null;
    if (prevId !== hoveredIdRef.current) {
      drawRef.current();
    }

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
          ? 'Target country!'
          : guessed.isBordering
            ? `Bordering · ${directionArrow(guessed.direction)} ${guessed.direction}`
            : `${formatDistance(guessed.distanceKm)} · ${directionArrow(guessed.direction)} ${guessed.direction}`,
        color: guessed.color,
      });
    } else if (revealedTargetId === hit.id) {
      setHoveredInfo({
        x,
        y,
        label: hit.name,
        detail: 'Mystery country',
        color: '#38bdf8',
      });
    } else if (interactive) {
      setHoveredInfo({
        x,
        y,
        label: 'Click to guess',
        detail: 'Or search by name',
      });
    } else {
      setHoveredInfo(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    dragStateRef.current = null;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (!drag.moved && interactive && onSelectCountry) {
      const hit = findCountryAtPoint(e.clientX, e.clientY);
      if (hit && !guessById.has(hit.id)) {
        onSelectCountry(hit);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.14 : 0.88;
    setZoomFactor((prev) =>
      Math.max(MIN_SCALE_FACTOR, Math.min(MAX_SCALE_FACTOR, prev * delta)),
    );
  };

  const resetView = () => {
    setZoomFactor(1);
    rotationRef.current = focusCountry
      ? [-focusCountry.centroid[0], clampLatitude(-focusCountry.centroid[1]), 0]
      : [-15, -25, 0];
    drawRef.current();
  };

  return (
    <div ref={containerRef} className="globe-stage">
      <canvas
        ref={canvasRef}
        className="globe-canvas"
        style={{ width: size.width, height: size.height }}
        aria-label="Interactive 3D world globe"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          hoveredIdRef.current = null;
          setHoveredInfo(null);
          drawRef.current();
        }}
        onWheel={handleWheel}
      />

      {hoveredInfo && (
        <div
          className="globe-tooltip"
          style={{
            left: Math.min(Math.max(hoveredInfo.x, 70), size.width - 70),
            top: Math.max(hoveredInfo.y - 16, 40),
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

      <div className="globe-controls" aria-label="Globe zoom controls">
        <button
          type="button"
          className="icon-btn"
          aria-label="Zoom in"
          onClick={() =>
            setZoomFactor((prev) => Math.min(MAX_SCALE_FACTOR, prev * 1.25))
          }
        >
          <Plus size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Zoom out"
          onClick={() =>
            setZoomFactor((prev) => Math.max(MIN_SCALE_FACTOR, prev / 1.25))
          }
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Reset globe view"
          onClick={resetView}
        >
          <RotateCcw size={15} />
        </button>
      </div>
    </div>
  );
}
