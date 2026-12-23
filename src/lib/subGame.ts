import type { HintItem } from '../types/game';
import type {
  CityMetadata,
  PracticeScope,
  RegionFeature,
  SubGuessRecord,
} from '../types/packs';
import { normalizeText } from './game';
import {
  bearingToDirection,
  calculateBearingDeg,
  EXACT_MATCH_COLOR,
  haversineDistanceKm,
  PROXIMITY_TIERS,
  type ProximityTier,
} from './geo';

export const REGION_PROXIMITY_TIERS: ProximityTier[] = [
  { id: 'bordering', label: 'Bordering!', shortLabel: '0 km', maxKm: 0, color: '#881337' },
  { id: 'ultra', label: 'Ultra close', shortLabel: '<60', maxKm: 60, color: '#dc2626' },
  { id: 'very-close', label: 'Very close', shortLabel: '<140', maxKm: 140, color: '#f97316' },
  { id: 'close', label: 'Close', shortLabel: '<250', maxKm: 250, color: '#f59e0b' },
  { id: 'warm', label: 'Warm', shortLabel: '<400', maxKm: 400, color: '#eab308' },
  { id: 'cool', label: 'Cool', shortLabel: '<600', maxKm: 600, color: '#fde68a' },
  { id: 'cold', label: 'Cold', shortLabel: '<850', maxKm: 850, color: '#c7d2fe' },
  { id: 'freezing', label: 'Freezing', shortLabel: '850+', maxKm: Infinity, color: '#f1f5f9' },
];

export const CITY_PROXIMITY_TIERS: ProximityTier[] = [
  { id: 'next-door', label: 'Next door!', shortLabel: '<12', maxKm: 12, color: '#881337' },
  { id: 'ultra', label: 'Ultra close', shortLabel: '<25', maxKm: 25, color: '#dc2626' },
  { id: 'very-close', label: 'Very close', shortLabel: '<45', maxKm: 45, color: '#f97316' },
  { id: 'close', label: 'Close', shortLabel: '<70', maxKm: 70, color: '#f59e0b' },
  { id: 'warm', label: 'Warm', shortLabel: '<100', maxKm: 100, color: '#eab308' },
  { id: 'cool', label: 'Cool', shortLabel: '<140', maxKm: 140, color: '#fde68a' },
  { id: 'cold', label: 'Cold', shortLabel: '<190', maxKm: 190, color: '#c7d2fe' },
  { id: 'freezing', label: 'Freezing', shortLabel: '190+', maxKm: Infinity, color: '#f1f5f9' },
];

export function getTiersForScope(scope: PracticeScope): ProximityTier[] {
  if (scope === 'regions') return REGION_PROXIMITY_TIERS;
  if (scope === 'cities') return CITY_PROXIMITY_TIERS;
  return PROXIMITY_TIERS;
}

export function distanceToColorForScope(
  distanceKm: number,
  scope: PracticeScope,
  isCorrect = false,
): string {
  if (isCorrect) return EXACT_MATCH_COLOR;
  const tiers = getTiersForScope(scope);
  const d = Math.max(0, Math.round(distanceKm));
  if (scope !== 'cities' && d === 0) return tiers[0]!.color;
  for (let i = 0; i < tiers.length; i += 1) {
    if (d <= tiers[i]!.maxKm) return tiers[i]!.color;
  }
  return tiers[tiers.length - 1]!.color;
}

export function proximityLabelForScope(
  distanceKm: number,
  scope: PracticeScope,
  isCorrect: boolean,
  isBordering = false,
): string {
  if (isCorrect) return 'Found it!';
  if (scope !== 'cities' && (isBordering || distanceKm === 0)) return 'Bordering!';
  const tiers = getTiersForScope(scope);
  const d = Math.max(0, Math.round(distanceKm));
  for (let i = 0; i < tiers.length; i += 1) {
    if (d <= tiers[i]!.maxKm) return tiers[i]!.label;
  }
  return tiers[tiers.length - 1]!.label;
}

/** Border-to-border distance in km between two sub-national regions (0 if bordering). */
export function calculateRegionDistanceKm(
  from: RegionFeature,
  to: RegionFeature,
): number {
  if (from.id === to.id) return 0;
  let minKm = haversineDistanceKm(from.centroid, to.centroid);
  const ptsA = from.borderPoints;
  const ptsB = to.borderPoints;
  for (let i = 0; i < ptsA.length; i += 1) {
    const a = ptsA[i]!;
    for (let j = 0; j < ptsB.length; j += 1) {
      const d = haversineDistanceKm(a, ptsB[j]!);
      if (d < minKm) {
        minKm = d;
        if (minKm <= 6) return 0;
      }
    }
  }
  return Math.round(minKm);
}

export function evaluateRegionGuess(
  guess: RegionFeature,
  target: RegionFeature,
  attempt: number,
): SubGuessRecord {
  const isCorrect = guess.id === target.id;
  const distanceKm = isCorrect ? 0 : calculateRegionDistanceKm(guess, target);
  const isBordering = !isCorrect && distanceKm === 0;
  const bearingDeg = isCorrect
    ? 0
    : calculateBearingDeg(guess.centroid, target.centroid);

  return {
    id: guess.id,
    name: guess.name,
    subtitle: `${guess.zone} · Cap. ${guess.capital}`,
    feature: guess.feature,
    coords: guess.centroid,
    distanceKm,
    isCorrect,
    isBordering,
    bearingDeg,
    direction: bearingToDirection(bearingDeg),
    color: distanceToColorForScope(distanceKm, 'regions', isCorrect),
    attempt,
  };
}

export function evaluateCityGuess(
  guess: CityMetadata,
  target: CityMetadata,
  attempt: number,
): SubGuessRecord {
  const isCorrect = guess.id === target.id;
  const distanceKm = isCorrect
    ? 0
    : Math.round(haversineDistanceKm(guess.coords, target.coords));
  const bearingDeg = isCorrect
    ? 0
    : calculateBearingDeg(guess.coords, target.coords);

  return {
    id: guess.id,
    name: guess.name,
    subtitle: `${guess.province} · ${guess.kind}`,
    coords: guess.coords,
    distanceKm,
    isCorrect,
    isBordering: false,
    bearingDeg,
    direction: bearingToDirection(bearingDeg),
    color: distanceToColorForScope(distanceKm, 'cities', isCorrect),
    attempt,
  };
}

export function pickRandomItem<T extends { id: string }>(
  items: T[],
  excludeId?: string,
  rng: () => number = Math.random,
): T {
  if (items.length === 0) throw new Error('Cannot pick from an empty list.');
  const pool =
    excludeId && items.length > 1
      ? items.filter((item) => item.id !== excludeId)
      : items;
  return pool[Math.min(Math.floor(rng() * pool.length), pool.length - 1)]!;
}

export function searchNamedEntities<
  T extends { id: string; name: string; aliases: string[] },
>(
  items: T[],
  query: string,
  guessedIds: ReadonlySet<string>,
  limit = 7,
): T[] {
  const q = normalizeText(query);
  if (!q) return [];
  const scored: Array<{ item: T; score: number }> = [];

  for (const item of items) {
    if (guessedIds.has(item.id)) continue;
    const normName = normalizeText(item.name);
    const normAliases = item.aliases.map(normalizeText);

    let score = -1;
    if (normName === q) score = 100;
    else if (normName.startsWith(q)) score = 80;
    else if (normAliases.some((a) => a === q)) score = 75;
    else if (normName.split(' ').some((w) => w.startsWith(q))) score = 60;
    else if (normAliases.some((a) => a.startsWith(q))) score = 55;
    else if (normName.includes(q)) score = 40;
    else if (normAliases.some((a) => a.includes(q))) score = 35;

    if (score > 0) scored.push({ item, score });
  }

  scored.sort(
    (a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'it'),
  );
  return scored.slice(0, limit).map((s) => s.item);
}

export function buildRegionHints(region: RegionFeature): HintItem[] {
  const letterCount = region.name.replace(/[^a-zA-ZÀ-ÿ]/g, '').length;
  return [
    { id: 'continent', label: 'Zone', value: region.zone },
    { id: 'subregion', label: 'Population', value: region.population },
    {
      id: 'first-letter',
      label: 'Name Clue',
      value: `Starts with "${region.name[0]}" (${letterCount} letters)`,
    },
    { id: 'capital', label: 'Capoluogo', value: region.capital },
  ];
}

export function buildCityHints(city: CityMetadata): HintItem[] {
  const letterCount = city.name.replace(/[^a-zA-ZÀ-ÿ]/g, '').length;
  return [
    { id: 'continent', label: 'Type', value: city.kind },
    {
      id: 'subregion',
      label: 'Province',
      value: `${city.provinceName} (${city.province})`,
    },
    {
      id: 'first-letter',
      label: 'Name Clue',
      value: `Starts with "${city.name[0]}" (${letterCount} letters)`,
    },
    { id: 'capital', label: 'Clue', value: city.clue },
  ];
}

export function sortSubGuessesByProximity(
  guesses: SubGuessRecord[],
): SubGuessRecord[] {
  return [...guesses].sort((a, b) => {
    if (a.isCorrect !== b.isCorrect) return a.isCorrect ? -1 : 1;
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    return b.attempt - a.attempt;
  });
}
