import { useEffect, useMemo, useRef, useState } from 'react';
import {
  geoContains,
  geoDistance,
  geoGraticule10,
  geoOrthographic,
  geoPath,
} from 'd3-geo';
import type { Feature, Geometry } from 'geojson';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { CONTINENT_CENTERS } from '../lib/modes';
import {
  destinationPoint,
  directionArrow,
  formatDistance,
  shadeHexColor,
} from '../lib/geo';
import type { ThemeDefinition } from '../lib/settings';
import type {
  ContinentFilter,
  CountryFeature,
  DistanceUnit,
  GuessRecord,
} from '../types/game';

interface GlobeProps {
  allLandFeatures: Array<Feature<Geometry>>;
  countries: CountryFeature[];
  guesses: GuessRecord[];
  /** Country to smoothly rotate the globe to focus on (latest guess or revealed target). */
  focusCountry: CountryFeature | null;
  /** Optional target country highlighted when the player wins or loses/gives up. */
  revealedTargetId: string | null;
  /** Optional callback when a user clicks an unguessed country on the globe. */
  onSelectCountry?: (country: CountryFeature) => void;
  /** Whether clicking countries submits a guess (true only in Easy mode while round is active). */
  allowClickGuess: boolean;
  /** Current theme palette for colorful globe rendering. */
  theme: ThemeDefinition;
  /** Distance formatting unit ('km' or 'mi'). */
  distanceUnit: DistanceUnit;
  /** Gently auto-rotates the globe before the first guess. */
  autoRotate: boolean;
  /** When set to a specific continent, highlights it, dims others, and restricts clicks to it. */
  activeContinent?: ContinentFilter;
}

const MIN_SCALE_FACTOR = 0.85;
const MAX_SCALE_FACTOR = 4.2;
const DRAG_SENSITIVITY = 0.32;
const AUTO_ROTATE_DEG_PER_SEC = 7.5;

function clampLatitude(lat: number): number {
  return Math.max(-85, Math.min(85, lat));
}

function normalizeLonDelta(delta: number): number {
  let d = (((delta + 180) % 360) + 360) % 360 - 180;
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
  allowClickGuess,
  theme,
  distanceUnit,
  autoRotate,
  activeContinent = 'All',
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

  const rotationRef = useRef<[number, number, number]>([-15, -22, 0]);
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
  const userInteractedRef = useRef(false);
  const drawRef = useRef<() => void>(() => {});
  const hoveredIdRef = useRef<string | null>(null);
  const hoverRafRef = useRef<number | null>(null);
  const pendingPointerRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const focusPulseRef = useRef(0);

  const guessById = useMemo(() => {
    const map = new Map<string, GuessRecord>();
    for (const g of guesses) map.set(g.country.id, g);
    return map;
  }, [guesses]);

  const countriesById = useMemo(() => {
    const map = new Map<string, CountryFeature>();
    for (const c of countries) map.set(c.id, c);
    return map;
  }, [countries]);

  // Pre-compute spherical bounding radius (radians) for fast O(1) hit-test rejection.
  const countryBounds = useMemo(() => {
    return countries.map((country) => {
      let maxRad = 0;
      for (const pt of country.borderPoints) {
        const d = geoDistance(country.centroid, pt);
        if (d > maxRad) maxRad = d;
      }
      return {
        country,
        maxRad: maxRad + 0.03,
      };
    });
  }, [countries]);

  const graticule = useMemo(() => geoGraticule10(), []);

  useEffect(() => {
    zoomRef.current = zoomFactor;
    drawRef.current();
  }, [zoomFactor]);

  // Reset idle auto-spin flag when a brand new round starts with no guesses.
  useEffect(() => {
    if (guesses.length === 0 && !focusCountry) {
      userInteractedRef.current = false;
    }
  }, [guesses.length, focusCountry]);

  // Resize observer so the globe stays crisp and centered across desktop and mobile.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Build draw function and re-render whenever data, theme, or viewport size changes.
  useEffect(() => {
    const draw = () => {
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

      const baseRadius = Math.min(width, height) * 0.44;
      const radius = baseRadius * zoomRef.current;
      const cx = width / 2;
      const cy = height / 2;

      const projection = geoOrthographic()
        .scale(radius)
        .translate([cx, cy])
        .clipAngle(90)
        .rotate(rotationRef.current);

      const path = geoPath(projection, ctx);

      // Vibrant outer atmospheric halo
      const glow = ctx.createRadialGradient(
        cx,
        cy,
        radius * 0.9,
        cx,
        cy,
        radius * 1.18,
      );
      glow.addColorStop(0, palette.glowInner);
      glow.addColorStop(0.5, palette.glowMid);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // Sunlit ocean sphere
      const ocean = ctx.createRadialGradient(
        cx - radius * 0.34,
        cy - radius * 0.34,
        radius * 0.06,
        cx,
        cy,
        radius,
      );
      ocean.addColorStop(0, palette.oceanInner);
      ocean.addColorStop(0.5, palette.oceanMid);
      ocean.addColorStop(1, palette.oceanOuter);
      ctx.beginPath();
      path({ type: 'Sphere' });
      ctx.fillStyle = ocean;
      ctx.fill();

      // Graticule grid
      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = palette.graticule;
      ctx.lineWidth = 0.75;
      ctx.stroke();

      // Base land layer: dim out-of-play countries when a specific continent is selected.
      if (activeContinent === 'All') {
        ctx.beginPath();
        for (const land of allLandFeatures) {
          path(land);
        }
        ctx.fillStyle = palette.landFill;
        ctx.fill();
        ctx.strokeStyle = palette.landStroke;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      } else {
        ctx.beginPath();
        for (const land of allLandFeatures) {
          path(land);
        }
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 0.5;
        ctx.stroke();

        // Highlight the active continent vibrantly so it pops immediately.
        ctx.beginPath();
        for (const c of countries) {
          if (c.continent === activeContinent) {
            path(c.feature);
          }
        }
        ctx.fillStyle = palette.landFill;
        ctx.fill();
        ctx.strokeStyle = palette.landHoverStroke;
        ctx.lineWidth = 1.05;
        ctx.stroke();
      }

      // Hover highlight on unguessed country (only in Easy click mode)
      if (allowClickGuess && hoveredIdRef.current && !guessById.has(hoveredIdRef.current)) {
        const hoveredCountry = countriesById.get(hoveredIdRef.current);
        if (hoveredCountry) {
          ctx.beginPath();
          path(hoveredCountry.feature);
          ctx.fillStyle = palette.landHoverFill;
          ctx.fill();
          ctx.strokeStyle = palette.landHoverStroke;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
      }

      // Guessed countries colored by distinct proximity tier with directional shadow toward target
      const boundsPath = geoPath(projection);
      for (const guess of guesses) {
        ctx.beginPath();
        path(guess.country.feature);

        let fillStyle: string | CanvasGradient = guess.color;
        if (!guess.isCorrect) {
          const pFrom = projection(guess.country.centroid);
          const pTo = projection(
            destinationPoint(guess.country.centroid, guess.bearingDeg, 350),
          );
          if (pFrom && pTo) {
            const dx = pTo[0] - pFrom[0];
            const dy = pTo[1] - pFrom[1];
            const len = Math.hypot(dx, dy);
            if (len > 0.001) {
              const ux = dx / len;
              const uy = dy / len;
              const [[x0, y0], [x1, y1]] = boundsPath.bounds(
                guess.country.feature,
              );
              const bw = x1 - x0;
              const bh = y1 - y0;
              if (Number.isFinite(bw) && Number.isFinite(bh) && (bw > 0 || bh > 0)) {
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
        ctx.lineWidth = guess.isCorrect ? 2.2 : guess.isBordering ? 2 : 1.05;
        ctx.stroke();
      }

      // Revealed target highlight if player lost or gave up
      if (revealedTargetId && !guessById.has(revealedTargetId)) {
        const target = countriesById.get(revealedTargetId);
        if (target) {
          ctx.beginPath();
          path(target.feature);
          ctx.fillStyle = palette.revealedFill;
          ctx.fill();
          ctx.strokeStyle = palette.revealedStroke;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }

      // Pulsing focus ring on latest guessed country or revealed target
      if (focusCountry) {
        const projected = projection(focusCountry.centroid);
        if (projected) {
          const [px, py] = projected;
          if (Math.hypot(px - cx, py - cy) < radius) {
            const pulse = focusPulseRef.current;
            const ringRadius = 6 + pulse * 15;
            ctx.beginPath();
            ctx.arc(px, py, ringRadius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - pulse) * 0.85})`;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(px, py, 3.6, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
          }
        }
      }

      // Glossy sunlit rim highlight
      ctx.beginPath();
      path({ type: 'Sphere' });
      ctx.strokeStyle = palette.rim;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    drawRef.current = draw;
    draw();
  }, [
    activeContinent,
    allLandFeatures,
    allowClickGuess,
    countries,
    countriesById,
    focusCountry,
    graticule,
    guessById,
    guesses,
    revealedTargetId,
    size,
    theme,
  ]);

  // Smoothly rotate globe to face the chosen continent in Practice mode.
  useEffect(() => {
    if (activeContinent === 'All' || guesses.length > 0) return;
    const center = CONTINENT_CENTERS[activeContinent];
    if (!center) return;
    userInteractedRef.current = true;
    const targetRot: [number, number] = [-center[0], clampLatitude(-center[1])];
    const startTime = performance.now();
    const startRot: [number, number] = [
      rotationRef.current[0],
      rotationRef.current[1],
    ];
    const dLon = normalizeLonDelta(targetRot[0] - startRot[0]);
    const dLat = targetRot[1] - startRot[1];
    const duration = 620;

    if (animFrameRef.current !== null)
      cancelAnimationFrame(animFrameRef.current);

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      rotationRef.current = [
        startRot[0] + dLon * eased,
        clampLatitude(startRot[1] + dLat * eased),
        0,
      ];
      drawRef.current();
      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [activeContinent, guesses.length]);

  // Gentle auto-rotate before the first guess (respects Settings toggle).
  useEffect(() => {
    if (!autoRotate || activeContinent !== 'All' || guesses.length > 0 || focusCountry) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (userInteractedRef.current || dragStateRef.current?.active) {
        return;
      }
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      rotationRef.current = [
        rotationRef.current[0] - AUTO_ROTATE_DEG_PER_SEC * dt,
        rotationRef.current[1],
        0,
      ];
      drawRef.current();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeContinent, autoRotate, guesses.length, focusCountry]);

  // Smooth fly-to animation when focusCountry changes
  useEffect(() => {
    if (!focusCountry) return;
    targetRotationRef.current = [
      -focusCountry.centroid[0],
      clampLatitude(-focusCountry.centroid[1]),
    ];

    const startTime = performance.now();
    const startRot: [number, number] = [
      rotationRef.current[0],
      rotationRef.current[1],
    ];
    const dLon = normalizeLonDelta(targetRotationRef.current[0] - startRot[0]);
    const dLat = targetRotationRef.current[1] - startRot[1];
    const duration = 680;

    if (animFrameRef.current !== null)
      cancelAnimationFrame(animFrameRef.current);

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

  const findCountryAtPoint = (
    clientX: number,
    clientY: number,
    onlyInteractiveOrGuessed = false,
  ): CountryFeature | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const baseRadius = Math.min(size.width, size.height) * 0.44;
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

    // Fast path for Medium/Hard hover: only test already-guessed countries + revealed target.
    if (onlyInteractiveOrGuessed && !allowClickGuess) {
      for (const guess of guesses) {
        if (geoContains(guess.country.feature, coords)) {
          return guess.country;
        }
      }
      if (revealedTargetId && !guessById.has(revealedTargetId)) {
        const revealed = countriesById.get(revealedTargetId);
        if (revealed && geoContains(revealed.feature, coords)) {
          return revealed;
        }
      }
      return null;
    }

    for (let i = 0; i < countryBounds.length; i += 1) {
      const { country, maxRad } = countryBounds[i]!;
      // Strictly ignore countries outside the selected Practice continent.
      if (activeContinent !== 'All' && country.continent !== activeContinent) {
        continue;
      }
      if (geoDistance(country.centroid, coords) > maxRad) continue;
      if (geoContains(country.feature, coords)) {
        return country;
      }
    }
    return null;
  };

  useEffect(() => {
    return () => {
      if (hoverRafRef.current !== null) {
        cancelAnimationFrame(hoverRafRef.current);
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    userInteractedRef.current = true;
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (hoverRafRef.current !== null) {
      cancelAnimationFrame(hoverRafRef.current);
      hoverRafRef.current = null;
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

    // Throttle hover hit-testing to at most once per animation frame.
    pendingPointerRef.current = { clientX: e.clientX, clientY: e.clientY };
    if (hoverRafRef.current !== null) return;

    hoverRafRef.current = requestAnimationFrame(() => {
      hoverRafRef.current = null;
      const pt = pendingPointerRef.current;
      const canvas = canvasRef.current;
      if (!pt || !canvas || dragStateRef.current?.active) return;

      const hit = findCountryAtPoint(pt.clientX, pt.clientY, true);
      const prevId = hoveredIdRef.current;
      hoveredIdRef.current = hit ? hit.id : null;
      if (prevId !== hoveredIdRef.current && allowClickGuess) {
        drawRef.current();
      }

      if (!hit) {
        setHoveredInfo(null);
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const x = pt.clientX - rect.left;
      const y = pt.clientY - rect.top;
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
              : `${formatDistance(guessed.distanceKm, distanceUnit)} · ${directionArrow(guessed.direction)} ${guessed.direction}`,
          color: guessed.color,
        });
      } else if (revealedTargetId === hit.id) {
        setHoveredInfo({
          x,
          y,
          label: hit.name,
          detail: 'Mystery country',
          color: theme.globe.revealedFill,
        });
      } else if (allowClickGuess) {
        setHoveredInfo({
          x,
          y,
          label: 'Click to guess',
          detail: 'Easy mode',
        });
      } else {
        setHoveredInfo(null);
      }
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    dragStateRef.current = null;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (!drag.moved && allowClickGuess && onSelectCountry) {
      const hit = findCountryAtPoint(e.clientX, e.clientY);
      if (
        hit &&
        !guessById.has(hit.id) &&
        (activeContinent === 'All' || hit.continent === activeContinent)
      ) {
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
      ? [
          -focusCountry.centroid[0],
          clampLatitude(-focusCountry.centroid[1]),
          0,
        ]
      : [-15, -22, 0];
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
            left: Math.min(Math.max(hoveredInfo.x, 76), size.width - 76),
            top: Math.max(hoveredInfo.y - 16, 44),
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
