import { loadWorldData } from '../data/worldAtlas';
import { createGameSnapshot, evaluateGuess } from './game';
import { buildShareText } from './share';

describe('buildShareText', () => {
  it('generates a spoiler-free share summary with emoji proximity row', () => {
    const { countries, countriesById } = loadWorldData();
    const italy = countriesById.get('380')!;
    const japan = countriesById.get('392')!;

    const base = createGameSnapshot(countries, 'hard');
    const game = {
      ...base,
      target: italy,
      status: 'won' as const,
      roundScore: 770,
      hintsRevealed: 1,
      guesses: [evaluateGuess(japan, italy, 1), evaluateGuess(italy, italy, 2)],
    };

    const text = buildShareText(game);
    expect(text).toContain('Globle (Hard)');
    expect(text).toContain('Solved in 2/6 · +770 pts · 1 hints');
    expect(text).toContain('🟩');
    expect(text).not.toContain('Italy');
    expect(text).toContain('https://lupilotss.github.io/Globle/');
  });
});
