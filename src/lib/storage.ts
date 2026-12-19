import type { DifficultyId, GameStats } from '../types/game';
import { isValidDifficulty } from './difficulty';

const STORAGE_KEY = 'globle:stats:v1';
const LAST_TARGET_KEY = 'globle:last-target:v1';
const DIFFICULTY_KEY = 'globle:difficulty:v1';

export function createEmptyStats(): GameStats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    bestStreak: 0,
    bestGuesses: null,
    totalWinGuesses: 0,
    totalScore: 0,
    bestScore: 0,
    winsByDifficulty: {
      easy: 0,
      medium: 0,
      hard: 0,
    },
    history: [],
  };
}

export function loadStats(): GameStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStats();
    const parsed = JSON.parse(raw) as Partial<GameStats>;
    const rawWins = parsed.winsByDifficulty;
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
      totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      winsByDifficulty: {
        easy:
          rawWins && typeof rawWins.easy === 'number' ? rawWins.easy : 0,
        medium:
          rawWins && typeof rawWins.medium === 'number' ? rawWins.medium : 0,
        hard:
          rawWins && typeof rawWins.hard === 'number' ? rawWins.hard : 0,
      },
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

export function recordWin(
  stats: GameStats,
  guessCount: number,
  score = 0,
  difficulty: DifficultyId = 'easy',
): GameStats {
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
    totalScore: stats.totalScore + score,
    bestScore: Math.max(stats.bestScore, score),
    winsByDifficulty: {
      ...stats.winsByDifficulty,
      [difficulty]: stats.winsByDifficulty[difficulty] + 1,
    },
    history: [...stats.history.slice(-29), guessCount],
  };
}

export function recordLoss(stats: GameStats): GameStats {
  return {
    ...stats,
    gamesPlayed: stats.gamesPlayed + 1,
    currentStreak: 0,
  };
}

/** Backwards-compatible alias for give-up events. */
export const recordGiveUp = recordLoss;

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

export function loadDifficulty(): DifficultyId {
  try {
    const raw = window.localStorage.getItem(DIFFICULTY_KEY);
    return isValidDifficulty(raw) ? raw : 'easy';
  } catch {
    return 'easy';
  }
}

export function saveDifficulty(difficulty: DifficultyId): void {
  try {
    window.localStorage.setItem(DIFFICULTY_KEY, difficulty);
  } catch {
    // Ignore storage errors.
  }
}
