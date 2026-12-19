import type {
  CompassDirection,
  CountryFeature,
  DistanceUnit,
} from '../types/game';

export const EARTH_RADIUS_KM = 6371;
/** Maximum practical distance on Earth for color normalization (half circumference ≈ 20,015 km). */
export const MAX_HEAT_DISTANCE_KM = 15000;
const KM_TO_MI = 0.621371;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/** Computes great-circle Haversine distance in kilometers between two [lon, lat] coordinates. */
export function haversineDistanceKm(
  from: [number, number],
  to: [number, number],
): number {
  const [lon1, lat1] = from;
  const [lon2, lat2] = to;

  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;

  const phi1 = lat1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const a = sinLat * sinLat + Math.cos(phi1) * Math.cos(phi2) * sinLon * sinLon;
  const clamped = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clamped), Math.sqrt(1 - clamped));

  return EARTH_RADIUS_KM * c;
}

/**
 * Computes approximate border-to-border distance in km between two countries.
 * Returns 0 when the two countries are identical or share a border / are virtually touching.
 */
export function calculateCountryDistanceKm(
  from: CountryFeature,
  to: CountryFeature,
): number {
  if (from.id === to.id) return 0;

  let minKm = haversineDistanceKm(from.centroid, to.centroid);

  const ptsA = from.borderPoints;
  const ptsB = to.borderPoints;
  for (let i = 0; i < ptsA.length; i += 1) {
    const a = ptsA[i]!;
    for (let j = 0; j < ptsB.length; j += 1) {
      const b = ptsB[j]!;
      const d = haversineDistanceKm(a, b);
      if (d < minKm) {
        minKm = d;
        if (minKm <= 15) return 0;
      }
    }
  }

  return Math.round(minKm);
}

/** Calculates initial forward compass bearing in degrees [0, 360) from [lon, lat] A to B. */
export function calculateBearingDeg(
  from: [number, number],
  to: [number, number],
): number {
  const [lon1, lat1] = from;
  const [lon2, lat2] = to;

  const phi1 = lat1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const dLambda = (lon2 - lon1) * DEG_TO_RAD;

  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);

  const theta = Math.atan2(y, x) * RAD_TO_DEG;
  return (theta + 360) % 360;
}

const COMPASS_POINTS: CompassDirection[] = [
  'N',
  'NE',
  'E',
  'SE',
  'S',
  'SW',
  'W',
  'NW',
];

const COMPASS_ARROWS: Record<CompassDirection, string> = {
  N: '↑',
  NE: '↗',
  E: '→',
  SE: '↘',
  S: '↓',
  SW: '↙',
  W: '←',
  NW: '↖',
};

const COMPASS_LABELS: Record<CompassDirection, string> = {
  N: 'North',
  NE: 'North-East',
  E: 'East',
  SE: 'South-East',
  S: 'South',
  SW: 'South-West',
  W: 'West',
  NW: 'North-West',
};

/** Converts a bearing in degrees [0, 360) into an 8-point compass direction. */
export function bearingToDirection(bearingDeg: number): CompassDirection {
  const normalized = ((bearingDeg % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return COMPASS_POINTS[index]!;
}

export function directionArrow(direction: CompassDirection): string {
  return COMPASS_ARROWS[direction];
}

export function directionLabel(direction: CompassDirection): string {
  return COMPASS_LABELS[direction];
}

/**
 * Converts distance (km) into normalized proximity heat [0, 1].
 * 1.0 = exact/adjacent (strong deep color), 0.0 = very far (pale light color).
 * Uses a mild power curve so nearby countries stand out clearly.
 */
export function distanceToHeat(distanceKm: number): number {
  const clamped = Math.max(0, Math.min(MAX_HEAT_DISTANCE_KM, distanceKm));
  const linear = 1 - clamped / MAX_HEAT_DISTANCE_KM;
  return Math.pow(linear, 1.35);
}

interface ColorStop {
  stop: number;
  r: number;
  g: number;
  b: number;
}

/**
 * Heatmap palette: very far = pale sunny cream, medium = vivid tangerine/coral,
 * very close = intense crimson magenta. Exact match gets vibrant emerald separately.
 */
const HEAT_STOPS: ColorStop[] = [
  { stop: 0.0, r: 254, g: 249, b: 231 }, // soft warm cream (very far)
  { stop: 0.25, r: 253, g: 214, b: 102 }, // sunny gold
  { stop: 0.5, r: 251, g: 146, b: 60 }, // vivid orange
  { stop: 0.78, r: 239, g: 68, b: 68 }, // bright red
  { stop: 1.0, r: 159, g: 18, b: 57 }, // deep crimson (adjacent/hot)
];

function lerp(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

/** Converts distance (km) to a hex fill color for the globe and guess list. */
export function distanceToColor(distanceKm: number, isCorrect = false): string {
  if (isCorrect) return '#10b981';

  const heat = distanceToHeat(distanceKm);
  let lower = HEAT_STOPS[0]!;
  let upper = HEAT_STOPS[HEAT_STOPS.length - 1]!;

  for (let i = 0; i < HEAT_STOPS.length - 1; i += 1) {
    const cur = HEAT_STOPS[i]!;
    const next = HEAT_STOPS[i + 1]!;
    if (heat >= cur.stop && heat <= next.stop) {
      lower = cur;
      upper = next;
      break;
    }
  }

  const span = upper.stop - lower.stop || 1;
  const t = Math.max(0, Math.min(1, (heat - lower.stop) / span));
  const r = lerp(lower.r, upper.r, t);
  const g = lerp(lower.g, upper.g, t);
  const b = lerp(lower.b, upper.b, t);

  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Formats distance cleanly in kilometers or miles (e.g., 1,240 km or 770 mi). */
export function formatDistance(
  distanceKm: number,
  unit: DistanceUnit = 'km',
): string {
  const value = unit === 'mi' ? distanceKm * KM_TO_MI : distanceKm;
  return `${Math.round(value).toLocaleString('en-US')} ${unit}`;
}

/** Returns a short qualitative proximity label. */
export function proximityLabel(
  distanceKm: number,
  isCorrect: boolean,
  isBordering: boolean,
): string {
  if (isCorrect) return 'Found it!';
  if (isBordering) return 'Bordering!';
  if (distanceKm < 600) return 'Scorching';
  if (distanceKm < 1500) return 'Very close';
  if (distanceKm < 3200) return 'Warm';
  if (distanceKm < 6000) return 'Cool';
  if (distanceKm < 9500) return 'Cold';
  return 'Freezing';
}
