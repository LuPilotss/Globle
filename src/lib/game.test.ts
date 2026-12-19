import { loadWorldData } from '../data/worldAtlas';
import {
  buildHints,
  createGameSnapshot,
  evaluateGuess,
  normalizeText,
  pickRandomCountry,
  searchCountries,
  sortGuessesByProximity,
} from './game';
import {
  createEmptyStats,
  getAverageGuesses,
  loadLastTargetId,
  loadStats,
  recordGiveUp,
  recordWin,
  saveLastTargetId,
  saveStats,
} from './storage';

describe('game engine', () => {
  const { countries, countriesById } = loadWorldData();

  it('normalizes diacritics and punctuation', () => {
    expect(normalizeText("Côte d'Ivoire")).toBe('cote d ivoire');
    expect(normalizeText('  España! ')).toBe('espana');
  });

  it('picks a different country when excludeId is provided', () => {
    const sample = countries.slice(0, 2);
    const chosen = pickRandomCountry(sample, sample[0]!.id, () => 0);
    expect(chosen.id).toBe(sample[1]!.id);
  });

  it('creates a clean initial snapshot', () => {
    const snap = createGameSnapshot(countries, 'medium', undefined, () => 0.5);
    expect(snap.difficulty).toBe('medium');
    expect(snap.status).toBe('playing');
    expect(snap.guesses).toHaveLength(0);
    expect(snap.hintsRevealed).toBe(0);
    expect(snap.gaveUp).toBe(false);
    expect(snap.roundScore).toBeNull();
  });

  it('evaluates exact, bordering, and distant guesses properly', () => {
    const italy = countriesById.get('380')!;
    const france = countriesById.get('250')!;
    const brazil = countriesById.get('076')!;

    const exact = evaluateGuess(italy, italy, 1);
    expect(exact.isCorrect).toBe(true);
    expect(exact.isBordering).toBe(false);
    expect(exact.distanceKm).toBe(0);
    expect(exact.heat).toBe(1);
    expect(exact.color).toBe('#10b981');

    const border = evaluateGuess(france, italy, 2);
    expect(border.isCorrect).toBe(false);
    expect(border.isBordering).toBe(true);
    expect(border.distanceKm).toBe(0);

    const far = evaluateGuess(brazil, italy, 3);
    expect(far.isCorrect).toBe(false);
    // Border-to-border distance from northern Brazil to southern Italy is ~6,686 km.
    expect(far.distanceKm).toBeGreaterThan(6000);
    expect(far.distanceKm).toBeLessThan(7500);
    expect(['NE', 'E']).toContain(far.direction);
  });

  it('supports alias and accent-insensitive autocomplete while excluding already guessed countries', () => {
    const usaId = '840';
    const results = searchCountries(countries, 'usa', new Set());
    expect(results.some((c) => c.id === usaId)).toBe(true);

    const filtered = searchCountries(countries, 'usa', new Set([usaId]));
    expect(filtered.some((c) => c.id === usaId)).toBe(false);

    const ivory = searchCountries(countries, 'cote divoire', new Set());
    expect(ivory.some((c) => c.id === '384')).toBe(true);
  });

  it('builds 5 ordered progressive hints', () => {
    const italy = countriesById.get('380')!;
    const hints = buildHints(italy);
    expect(hints).toHaveLength(5);
    expect(hints.map((h) => h.id)).toEqual([
      'continent',
      'subregion',
      'first-letter',
      'capital',
      'flag',
    ]);
    expect(hints[0]!.value).toBe('Europe');
    expect(hints[3]!.value).toBe('Rome');
  });

  it('sorts guesses from closest to farthest with exact match first', () => {
    const italy = countriesById.get('380')!;
    const japan = countriesById.get('392')!;
    const germany = countriesById.get('276')!;

    const g1 = evaluateGuess(japan, italy, 1);
    const g2 = evaluateGuess(germany, italy, 2);
    const g3 = evaluateGuess(italy, italy, 3);

    const sorted = sortGuessesByProximity([g1, g2, g3]);
    expect(sorted.map((g) => g.country.id)).toEqual(['380', '276', '392']);
  });
});

describe('stats storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('records wins, streaks, scores, difficulty breakdown, and losses cleanly', () => {
    let stats = createEmptyStats();
    stats = recordWin(stats, 6, 450, 'medium');
    expect(stats.gamesWon).toBe(1);
    expect(stats.currentStreak).toBe(1);
    expect(stats.bestGuesses).toBe(6);
    expect(stats.totalScore).toBe(450);
    expect(stats.bestScore).toBe(450);
    expect(stats.winsByDifficulty.medium).toBe(1);
    expect(getAverageGuesses(stats)).toBe('6.0');

    stats = recordWin(stats, 4, 880, 'hard');
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(2);
    expect(stats.bestGuesses).toBe(4);
    expect(stats.totalScore).toBe(1330);
    expect(stats.bestScore).toBe(880);
    expect(stats.winsByDifficulty.hard).toBe(1);
    expect(getAverageGuesses(stats)).toBe('5.0');

    stats = recordGiveUp(stats);
    expect(stats.gamesPlayed).toBe(3);
    expect(stats.currentStreak).toBe(0);
    expect(stats.bestStreak).toBe(2);
  });

  it('persists and reloads stats and last target id', () => {
    const stats = recordWin(createEmptyStats(), 5);
    saveStats(stats);
    saveLastTargetId('380');

    expect(loadStats().gamesWon).toBe(1);
    expect(loadLastTargetId()).toBe('380');
  });
});
