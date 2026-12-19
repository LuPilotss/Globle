import type {
  CompassDirection,
  CountryFeature,
  DistanceUnit,
} from '../types/game';

export const EARTH_RADIUS_KM = 6371;
/** Maximum practical distance on Earth for heat normalization (half circumference ≈ 20,015 km). */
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
 */
export function distanceToHeat(distanceKm: number): number {
  const clamped = Math.max(0, Math.min(MAX_HEAT_DISTANCE_KM, distanceKm));
  const linear = 1 - clamped / MAX_HEAT_DISTANCE_KM;
  return Math.pow(linear, 1.35);
}

export interface ProximityTier {
  id: string;
  label: string;
  shortLabel: string;
  maxKm: number;
  color: string;
}

/**
 * Sharply distinct proximity color tiers so players can immediately tell apart
 * Bordering (0 km), 1-250 km, 251-600 km, 601-1200 km, 1201-2500 km, and farther guesses.
 */
export const PROXIMITY_TIERS: ProximityTier[] = [
  { id: 'bordering', label: 'Bordering!', shortLabel: '0 km', maxKm: 0, color: '#881337' }, // deep royal burgundy-magenta
  { id: 'ultra', label: 'Ultra close', shortLabel: '<250', maxKm: 250, color: '#dc2626' }, // vivid crimson red
  { id: 'very-close', label: 'Very close', shortLabel: '<600', maxKm: 600, color: '#f97316' }, // fiery orange
  { id: 'close', label: 'Close', shortLabel: '<1.2k', maxKm: 1200, color: '#f59e0b' }, // warm amber
  { id: 'warm', label: 'Warm', shortLabel: '<2.5k', maxKm: 2500, color: '#eab308' }, // bright gold-yellow
  { id: 'cool', label: 'Cool', shortLabel: '<5k', maxKm: 5000, color: '#fde68a' }, // pale sand
  { id: 'cold', label: 'Cold', shortLabel: '<9k', maxKm: 9000, color: '#c7d2fe' }, // cool lavender-ice
  { id: 'freezing', label: 'Freezing', shortLabel: '9k+', maxKm: Infinity, color: '#f1f5f9' }, // crisp frost white
];

export const EXACT_MATCH_COLOR = '#10b981';

/** Converts distance (km) to a sharply distinguishable hex color for globe & guess rows. */
export function distanceToColor(distanceKm: number, isCorrect = false): string {
  if (isCorrect) return EXACT_MATCH_COLOR;
  const d = Math.max(0, Math.round(distanceKm));
  if (d === 0) return PROXIMITY_TIERS[0]!.color;

  for (let i = 1; i < PROXIMITY_TIERS.length; i += 1) {
    const tier = PROXIMITY_TIERS[i]!;
    if (d <= tier.maxKm) {
      return tier.color;
    }
  }
  return PROXIMITY_TIERS[PROXIMITY_TIERS.length - 1]!.color;
}

/** Calculates a destination [lon, lat] moving along a great circle from `from` at `bearingDeg`. */
export function destinationPoint(
  from: [number, number],
  bearingDeg: number,
  distanceKm = 450,
): [number, number] {
  const [lon1, lat1] = from;
  const phi1 = lat1 * DEG_TO_RAD;
  const lambda1 = lon1 * DEG_TO_RAD;
  const theta = bearingDeg * DEG_TO_RAD;
  const delta = distanceKm / EARTH_RADIUS_KM;

  const sinPhi2 =
    Math.sin(phi1) * Math.cos(delta) +
    Math.cos(phi1) * Math.sin(delta) * Math.cos(theta);
  const phi2 = Math.asin(Math.max(-1, Math.min(1, sinPhi2)));

  const lambda2 =
    lambda1 +
    Math.atan2(
      Math.sin(theta) * Math.sin(delta) * Math.cos(phi1),
      Math.cos(delta) - Math.sin(phi1) * Math.sin(phi2),
    );

  const lonDeg = (((lambda2 * RAD_TO_DEG + 540) % 360) - 180);
  return [lonDeg, phi2 * RAD_TO_DEG];
}

/**
 * Shades a hex color lighter (amount > 0, mixes toward white) or
 * stronger/darker (amount < 0, mixes toward rich shadow).
 */
export function shadeHexColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const t = Math.max(-1, Math.min(1, amount));

  const channels = [0, 2, 4].map((offset) => {
    const c = parseInt(clean.slice(offset, offset + 2), 16);
    if (t >= 0) {
      return Math.round(c + (255 - c) * t);
    }
    return Math.round(c * (1 + t));
  });

  return `#${channels.map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('')}`;
}

/** Formats distance cleanly in kilometers or miles (e.g., 1,240 km or 770 mi). */
export function formatDistance(
  distanceKm: number,
  unit: DistanceUnit = 'km',
): string {
  const value = unit === 'mi' ? distanceKm * KM_TO_MI : distanceKm;
  return `${Math.round(value).toLocaleString('en-US')} ${unit}`;
}

/** Returns a short qualitative proximity label matching PROXIMITY_TIERS. */
export function proximityLabel(
  distanceKm: number,
  isCorrect: boolean,
  isBordering: boolean,
): string {
  if (isCorrect) return 'Found it!';
  if (isBordering || distanceKm === 0) return 'Bordering!';
  if (distanceKm <= 250) return 'Ultra close';
  if (distanceKm <= 600) return 'Very close';
  if (distanceKm <= 1200) return 'Close';
  if (distanceKm <= 2500) return 'Warm';
  if (distanceKm <= 5000) return 'Cool';
  if (distanceKm <= 9000) return 'Cold';
  return 'Freezing';
}
