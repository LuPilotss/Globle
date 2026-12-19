import {
  calculatePotentialScore,
  calculateScoreBreakdown,
  canChangeDifficulty,
  DIFFICULTIES,
  getRemainingGuesses,
  isValidDifficulty,
} from './difficulty';

describe('difficulty config and scoring', () => {
  it('enforces globe-click and guess-limit rules per mode', () => {
    expect(DIFFICULTIES.easy.allowGlobeClick).toBe(true);
    expect(DIFFICULTIES.easy.maxGuesses).toBe(12);

    expect(DIFFICULTIES.medium.allowGlobeClick).toBe(false);
    expect(DIFFICULTIES.medium.maxGuesses).toBe(8);

    expect(DIFFICULTIES.hard.allowGlobeClick).toBe(false);
    expect(DIFFICULTIES.hard.maxGuesses).toBe(6);
  });

  it('awards low score on Easy, solid on Medium, high on Hard', () => {
    const easy = calculateScoreBreakdown('easy', 1, 0).finalScore;
    const medium = calculateScoreBreakdown('medium', 1, 0).finalScore;
    const hard = calculateScoreBreakdown('hard', 1, 0).finalScore;

    expect(easy).toBe(100);
    expect(medium).toBe(450);
    expect(hard).toBe(1000);
    expect(easy).toBeLessThan(medium);
    expect(medium).toBeLessThan(hard);
  });

  it('reduces score with more guesses and applies heavy hint penalties in Hard', () => {
    const hardFast = calculateScoreBreakdown('hard', 2, 0).finalScore;
    const hardSlow = calculateScoreBreakdown('hard', 6, 0).finalScore;
    const hardHinted = calculateScoreBreakdown('hard', 2, 3).finalScore;

    expect(hardSlow).toBeLessThan(hardFast);
    expect(hardHinted).toBe(hardFast - 3 * DIFFICULTIES.hard.hintPenalty);

    // Using maximum guesses and all hints on Hard can drop score to 0.
    const hardWiped = calculateScoreBreakdown('hard', 6, 5).finalScore;
    expect(hardWiped).toBe(0);
  });

  it('computes live potential score and remaining guesses', () => {
    expect(calculatePotentialScore('medium', 0, 0)).toBe(450);
    expect(calculatePotentialScore('medium', 2, 1)).toBe(450 - 80 - 25);

    expect(getRemainingGuesses('easy', 3)).toBe(9);
    expect(getRemainingGuesses('easy', 12)).toBe(0);
    expect(getRemainingGuesses('medium', 3)).toBe(5);
    expect(getRemainingGuesses('hard', 6)).toBe(0);
  });

  it('locks difficulty changes while on an active streak', () => {
    expect(canChangeDifficulty({ currentStreak: 0 })).toBe(true);
    expect(canChangeDifficulty({ currentStreak: 1 })).toBe(false);
    expect(canChangeDifficulty({ currentStreak: 7 })).toBe(false);
  });

  it('validates difficulty IDs', () => {
    expect(isValidDifficulty('easy')).toBe(true);
    expect(isValidDifficulty('medium')).toBe(true);
    expect(isValidDifficulty('hard')).toBe(true);
    expect(isValidDifficulty('extreme')).toBe(false);
  });
});
