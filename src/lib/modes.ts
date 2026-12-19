import type {
  Continent,
  ContinentFilter,
  CountryFeature,
  DifficultyId,
} from '../types/game';

const DAILY_STORAGE_KEY = 'globle:daily:v1';

export const CONTINENT_FILTERS: ContinentFilter[] = [
  'All',
  'Africa',
  'Asia',
  'Europe',
  'North America',
  'Oceania',
  'South America',
];

export const CONTINENT_CENTERS: Record<Continent, [number, number]> = {
  Africa: [20, 4],
  Asia: [88, 34],
  Europe: [15, 50],
  'North America': [-100, 40],
  Oceania: [142, -24],
  'South America': [-60, -18],
};

export interface DailyProgress {
  dateKey: string;
  difficulty: DifficultyId;
  guessIds: string[];
  hintsRevealed: number;
  status: 'playing' | 'won' | 'lost';
  gaveUp: boolean;
  roundScore: number | null;
}

/** Returns local calendar date key as YYYY-MM-DD. */
export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Deterministic FNV-1a 32-bit string hash for daily seeding. */
export function hashDateSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Deterministically selects the same mystery country for every player on a given date. */
export function pickDailyCountry(
  countries: CountryFeature[],
  dateKey: string,
): CountryFeature {
  if (countries.length === 0) {
    throw new Error('Cannot pick daily country from an empty list.');
  }
  const index = hashDateSeed(`globle-daily:${dateKey}`) % countries.length;
  return countries[index]!;
}

/** Filters playable countries by continent (returns all when filter is 'All'). */
export function filterCountriesByContinent(
  countries: CountryFeature[],
  filter: ContinentFilter,
): CountryFeature[] {
  if (filter === 'All') return countries;
  return countries.filter((c) => c.continent === filter);
}

/** Formats time remaining until local midnight for the next Daily Challenge. */
export function formatTimeUntilNextDay(now: Date = new Date()): string {
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
  );
  const diffMs = Math.max(0, tomorrow.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export function loadDailyProgress(dateKey: string): DailyProgress | null {
  try {
    const raw = window.localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyProgress>;
    if (parsed.dateKey !== dateKey) return null;
    if (!Array.isArray(parsed.guessIds)) return null;
    return {
      dateKey,
      difficulty:
        parsed.difficulty === 'easy' ||
        parsed.difficulty === 'medium' ||
        parsed.difficulty === 'hard'
          ? parsed.difficulty
          : 'medium',
      guessIds: parsed.guessIds.filter((id): id is string => typeof id === 'string'),
      hintsRevealed:
        typeof parsed.hintsRevealed === 'number' ? parsed.hintsRevealed : 0,
      status:
        parsed.status === 'won' || parsed.status === 'lost'
          ? parsed.status
          : 'playing',
      gaveUp: Boolean(parsed.gaveUp),
      roundScore:
        typeof parsed.roundScore === 'number' ? parsed.roundScore : null,
    };
  } catch {
    return null;
  }
}

export function saveDailyProgress(progress: DailyProgress): void {
  try {
    window.localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors.
  }
}

export function clearDailyProgress(): void {
  try {
    window.localStorage.removeItem(DAILY_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
