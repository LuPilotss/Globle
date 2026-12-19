import { iso2ToFlagEmoji } from '../data/countryMetadata';
import type {
  CountryFeature,
  DifficultyId,
  GameSnapshot,
  GuessRecord,
  HintItem,
} from '../types/game';
import {
  bearingToDirection,
  calculateBearingDeg,
  calculateCountryDistanceKm,
  distanceToColor,
  distanceToHeat,
} from './geo';

/** Normalizes text for accent-insensitive, punctuation-tolerant matching. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Picks a random country, avoiding the excluded country id so consecutive rounds differ. */
export function pickRandomCountry(
  countries: CountryFeature[],
  excludeId?: string,
  rng: () => number = Math.random,
): CountryFeature {
  if (countries.length === 0) {
    throw new Error('Cannot pick a country from an empty list.');
  }

  const pool =
    excludeId && countries.length > 1
      ? countries.filter((c) => c.id !== excludeId)
      : countries;

  const index = Math.floor(rng() * pool.length);
  return pool[Math.min(index, pool.length - 1)]!;
}

/** Creates a fresh round state targeting a randomly selected country. */
export function createGameSnapshot(
  countries: CountryFeature[],
  difficulty: DifficultyId = 'easy',
  previousTargetId?: string,
  rng: () => number = Math.random,
): GameSnapshot {
  return {
    difficulty,
    target: pickRandomCountry(countries, previousTargetId, rng),
    guesses: [],
    hintsRevealed: 0,
    status: 'playing',
    lastGuessedId: null,
    gaveUp: false,
    roundScore: null,
  };
}

/** Builds a GuessRecord evaluating a guessed country against the round's target. */
export function evaluateGuess(
  guess: CountryFeature,
  target: CountryFeature,
  attempt: number,
): GuessRecord {
  const isCorrect = guess.id === target.id;
  const distanceKm = isCorrect ? 0 : calculateCountryDistanceKm(guess, target);
  const isBordering = !isCorrect && distanceKm === 0;
  const bearingDeg = isCorrect
    ? 0
    : calculateBearingDeg(guess.centroid, target.centroid);
  const direction = bearingToDirection(bearingDeg);
  const heat = isCorrect ? 1 : distanceToHeat(distanceKm);
  const color = distanceToColor(distanceKm, isCorrect);

  return {
    country: guess,
    distanceKm,
    isCorrect,
    isBordering,
    bearingDeg,
    direction,
    heat,
    color,
    attempt,
  };
}

/** Filters and ranks playable countries for the autocomplete input. */
export function searchCountries(
  countries: CountryFeature[],
  query: string,
  guessedIds: ReadonlySet<string>,
  limit = 7,
): CountryFeature[] {
  const q = normalizeText(query);
  if (!q) return [];

  const scored: Array<{ country: CountryFeature; score: number }> = [];

  for (const country of countries) {
    if (guessedIds.has(country.id)) continue;

    const normName = normalizeText(country.name);
    const normAliases = country.aliases.map(normalizeText);

    let score = -1;
    if (normName === q) {
      score = 100;
    } else if (normName.startsWith(q)) {
      score = 80;
    } else if (normAliases.some((a) => a === q)) {
      score = 75;
    } else if (normName.split(' ').some((word) => word.startsWith(q))) {
      score = 60;
    } else if (normAliases.some((a) => a.startsWith(q))) {
      score = 55;
    } else if (normName.includes(q)) {
      score = 40;
    } else if (normAliases.some((a) => a.includes(q))) {
      score = 35;
    }

    if (score > 0) {
      scored.push({ country, score });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score || a.country.name.localeCompare(b.country.name),
  );

  return scored.slice(0, limit).map((item) => item.country);
}

/** Returns all progressive hints available for the target country, ordered easiest-last. */
export function buildHints(target: CountryFeature): HintItem[] {
  const letterCount = target.name.replace(/[^a-zA-Z]/g, '').length;
  return [
    {
      id: 'continent',
      label: 'Continent',
      value: target.continent,
    },
    {
      id: 'subregion',
      label: 'Region',
      value: target.subregion,
    },
    {
      id: 'first-letter',
      label: 'Name Clue',
      value: `Starts with "${target.name[0]}" (${letterCount} letters)`,
    },
    {
      id: 'capital',
      label: 'Capital',
      value: target.capital,
    },
    {
      id: 'flag',
      label: 'Flag',
      value: iso2ToFlagEmoji(target.iso2),
    },
  ];
}

/** Returns guesses sorted from closest (hottest) to farthest (coldest). */
export function sortGuessesByProximity(guesses: GuessRecord[]): GuessRecord[] {
  return [...guesses].sort((a, b) => {
    if (a.isCorrect !== b.isCorrect) return a.isCorrect ? -1 : 1;
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    return b.attempt - a.attempt;
  });
}
