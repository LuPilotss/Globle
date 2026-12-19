import type { GameMode, GameSnapshot, GuessRecord } from '../types/game';
import { DIFFICULTIES } from './difficulty';

function heatToEmoji(guess: GuessRecord): string {
  if (guess.isCorrect) return '🟩';
  if (guess.heat >= 0.78) return '🟥';
  if (guess.heat >= 0.45) return '🟧';
  if (guess.heat >= 0.2) return '🟨';
  return '⬜';
}

/** Builds a spoiler-free shareable text summary of a completed Globle round. */
export function buildShareText(
  game: GameSnapshot,
  mode: GameMode = 'unlimited',
  dailyDateKey?: string,
): string {
  const cfg = DIFFICULTIES[game.difficulty];
  const tries =
    cfg.maxGuesses === null
      ? `${game.guesses.length}`
      : `${game.guesses.length}/${cfg.maxGuesses}`;
  const statusLine =
    game.status === 'won'
      ? `Solved in ${tries} · +${game.roundScore ?? 0} pts`
      : `Missed (${tries}) · 0 pts`;
  const hintsLine =
    game.hintsRevealed > 0 ? ` · ${game.hintsRevealed} hints` : ' · No hints';
  const grid = game.guesses.map(heatToEmoji).join('');

  const header =
    mode === 'daily' && dailyDateKey
      ? `🌍 Globle Daily ${dailyDateKey} (${cfg.label})`
      : mode === 'practice'
        ? `🌍 Globle Practice (${cfg.label})`
        : `🌍 Globle (${cfg.label})`;

  return [
    header,
    `${statusLine}${hintsLine}`,
    grid,
    'https://lupilotss.github.io/Globle/',
  ].join('\n');
}
