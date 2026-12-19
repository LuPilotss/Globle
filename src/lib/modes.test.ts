import { loadWorldData } from '../data/worldAtlas';
import {
  clearDailyProgress,
  filterCountriesByContinent,
  formatTimeUntilNextDay,
  getTodayKey,
  loadDailyProgress,
  pickDailyCountry,
  saveDailyProgress,
} from './modes';

describe('daily and practice mode helpers', () => {
  const { countries } = loadWorldData();

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('produces deterministic YYYY-MM-DD keys and consistent daily country per date', () => {
    const d1 = getTodayKey(new Date(2026, 11, 19));
    expect(d1).toBe('2026-12-19');

    const pickA = pickDailyCountry(countries, '2026-12-19');
    const pickB = pickDailyCountry(countries, '2026-12-19');
    const pickOther = pickDailyCountry(countries, '2026-12-20');

    expect(pickA.id).toBe(pickB.id);
    expect(pickOther.id).toBeDefined();
  });

  it('filters countries by continent correctly', () => {
    expect(filterCountriesByContinent(countries, 'All')).toHaveLength(
      countries.length,
    );
    const europe = filterCountriesByContinent(countries, 'Europe');
    expect(europe.length).toBeGreaterThan(30);
    expect(europe.every((c) => c.continent === 'Europe')).toBe(true);
  });

  it('persists, reloads, and clears daily progress matching today only', () => {
    saveDailyProgress({
      dateKey: '2026-12-19',
      difficulty: 'medium',
      guessIds: ['380'],
      hintsRevealed: 1,
      status: 'playing',
      gaveUp: false,
      roundScore: null,
    });

    expect(loadDailyProgress('2026-12-19')?.guessIds).toEqual(['380']);
    expect(loadDailyProgress('2026-12-20')).toBeNull();

    clearDailyProgress();
    expect(loadDailyProgress('2026-12-19')).toBeNull();
  });

  it('formats remaining time until tomorrow cleanly', () => {
    const result = formatTimeUntilNextDay(new Date(2026, 11, 19, 18, 30, 0));
    expect(result).toBe('5h 30m');
  });
});
