import type {
  DifficultyConfig,
  DifficultyId,
  GameStats,
  ScoreBreakdown,
} from '../types/game';

export const DIFFICULTY_ORDER: DifficultyId[] = ['easy', 'medium', 'hard'];

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    tagline: 'Click the globe freely, unlimited tries, light points.',
    allowGlobeClick: true,
    maxGuesses: null,
    baseScore: 100,
    guessPenalty: 6,
    hintPenalty: 5,
    minScore: 15,
    accent: '#10b981',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    tagline: 'Type country names only, max 8 tries, solid points.',
    allowGlobeClick: false,
    maxGuesses: 8,
    baseScore: 450,
    guessPenalty: 40,
    hintPenalty: 25,
    minScore: 60,
    accent: '#f59e0b',
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    tagline: 'Type only, 6 tries max, heavy hint penalties, huge score!',
    allowGlobeClick: false,
    maxGuesses: 6,
    baseScore: 1000,
    guessPenalty: 110,
    hintPenalty: 120,
    minScore: 0,
    accent: '#ef4444',
  },
};

export function getDifficultyConfig(id: DifficultyId): DifficultyConfig {
  return DIFFICULTIES[id];
}

/**
 * Computes the score breakdown for winning a round with the given guesses and hints used.
 */
export function calculateScoreBreakdown(
  difficultyId: DifficultyId,
  guessCount: number,
  hintsUsed: number,
): ScoreBreakdown {
  const cfg = DIFFICULTIES[difficultyId];
  const extraGuesses = Math.max(0, guessCount - 1);
  const guessPenaltyTotal = extraGuesses * cfg.guessPenalty;
  const hintPenaltyTotal = Math.max(0, hintsUsed) * cfg.hintPenalty;
  const raw = cfg.baseScore - guessPenaltyTotal - hintPenaltyTotal;
  const finalScore = Math.max(cfg.minScore, raw);

  return {
    baseScore: cfg.baseScore,
    guessPenaltyTotal,
    hintPenaltyTotal,
    finalScore,
  };
}

/** Returns the live potential score if the player guesses correctly on the next try. */
export function calculatePotentialScore(
  difficultyId: DifficultyId,
  guessesSoFar: number,
  hintsUsed: number,
): number {
  return calculateScoreBreakdown(difficultyId, guessesSoFar + 1, hintsUsed)
    .finalScore;
}

/** Returns remaining guesses, or null for unlimited (Easy) mode. */
export function getRemainingGuesses(
  difficultyId: DifficultyId,
  guessesSoFar: number,
): number | null {
  const max = DIFFICULTIES[difficultyId].maxGuesses;
  if (max === null) return null;
  return Math.max(0, max - guessesSoFar);
}

/**
 * Difficulty can only be changed when the player is NOT in an active winning streak.
 * Once a streak starts (currentStreak > 0), difficulty stays locked until the streak is lost.
 */
export function canChangeDifficulty(stats: Pick<GameStats, 'currentStreak'>): boolean {
  return stats.currentStreak === 0;
}

export function isValidDifficulty(value: unknown): value is DifficultyId {
  return value === 'easy' || value === 'medium' || value === 'hard';
}
