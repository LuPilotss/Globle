import type { GameStats } from '../types/game';

const STORAGE_KEY = 'globle:stats:v1';
const LAST_TARGET_KEY = 'globle:last-target:v1';

export function createEmptyStats(): GameStats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    bestStreak: 0,
    bestGuesses: null,
    totalWinGuesses: 0,
    history: [],
  };
}

export function loadStats(): GameStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw) as Partial<GameStats>;
    return {
      gamesPlayed:
        typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
      gamesWon: typeof parsed.gamesWon === 'number' ? parsed.gamesWon : 0,
      currentStreak:
        typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      bestGuesses:
        typeof parsed.bestGuesses === 'number' ? parsed.bestGuesses : null,
      totalWinGuesses:
        typeof parsed.totalWinGuesses === 'number' ? parsed.totalWinGuesses : 0,
      history: Array.isArray(parsed.history)
        ? parsed.history.filter((n): n is number => typeof n === 'number')
        : [],
    };
  } catch {
    return createEmptyStats();
  }
}

export function saveStats(stats: GameStats): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore quota or private-browsing storage errors.
  }
}

export function recordWin(stats: GameStats, guessCount: number): GameStats {
  const currentStreak = stats.currentStreak + 1;
  return {
    gamesPlayed: stats.gamesPlayed + 1,
    gamesWon: stats.gamesWon + 1,
    currentStreak,
    bestStreak: Math.max(stats.bestStreak, currentStreak),
    bestGuesses:
      stats.bestGuesses === null
        ? guessCount
        : Math.min(stats.bestGuesses, guessCount),
    totalWinGuesses: stats.totalWinGuesses + guessCount,
    history: [...stats.history.slice(-29), guessCount],
  };
}

export function recordGiveUp(stats: GameStats): GameStats {
  return {
    ...stats,
    gamesPlayed: stats.gamesPlayed + 1,
    currentStreak: 0,
  };
}

export function getAverageGuesses(stats: GameStats): string {
  if (stats.gamesWon === 0) return '—';
  return (stats.totalWinGuesses / stats.gamesWon).toFixed(1);
}

export function loadLastTargetId(): string | undefined {
  try {
    return window.localStorage.getItem(LAST_TARGET_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

export function saveLastTargetId(id: string): void {
  try {
    window.localStorage.setItem(LAST_TARGET_KEY, id);
  } catch {
    // Ignore storage errors.
  }
}
