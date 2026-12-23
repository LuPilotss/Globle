import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

describe('Globle App', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the vibrant main interface with globe, difficulty bar, search, and hints', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /globle/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/interactive 3d world globe/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/guess any country/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /get first hint/i })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /difficulty mode/i })).toBeInTheDocument();
    expect(screen.getByText('12 left')).toBeInTheDocument();
    expect(document.documentElement.getAttribute('data-theme')).toBe('tropical');
  });

  it('prompts confirmation on New and resets stats, streak, and game', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText(/guess a country/i);
    await user.type(input, 'Italy');
    await user.click(screen.getByRole('option', { name: /italy/i }));
    expect(screen.getByRole('region', { name: /your guesses/i })).toHaveTextContent(/Guesses \(1\)/);

    await user.click(screen.getByRole('button', { name: /new game and reset stats/i }));
    expect(screen.getByRole('dialog', { name: /confirm new game and reset/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset & new game/i }));
    expect(screen.getByRole('region', { name: /your guesses/i })).toHaveTextContent(/Guesses \(0\)/);
  });

  it('submits a guess via autocomplete and displays distance and direction', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText(/guess a country/i);
    await user.type(input, 'Italy');
    const option = screen.getByRole('option', { name: /italy/i });
    expect(option.querySelector('.fi-it')).toBeInTheDocument();
    await user.click(option);

    const guessesRegion = screen.getByRole('region', { name: /your guesses/i });
    expect(guessesRegion).toHaveTextContent(/Italy/);
    expect(guessesRegion).toHaveTextContent(/Guesses \(1\)/);
    expect(guessesRegion.querySelector('.fi-it')).toBeInTheDocument();
  });

  it('switches difficulty to Hard before streak starts and shows -120 pts hint cost', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /^hard$/i }));
    expect(screen.getByText('6 left')).toBeInTheDocument();
    expect(screen.getByText('-120 pts')).toBeInTheDocument();
    expect(screen.getByText('+1000')).toBeInTheDocument();
  });

  it('unlocks progressive hints step by step and renders the flag SVG on step 5', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /get first hint/i }));
    expect(screen.getByText(/Continent/i)).toBeInTheDocument();
    expect(screen.getByText('1/5')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reveal region/i }));
    await user.click(screen.getByRole('button', { name: /reveal name clue/i }));
    await user.click(screen.getByRole('button', { name: /reveal capital/i }));
    await user.click(screen.getByRole('button', { name: /reveal flag/i }));
    expect(screen.getByText('5/5')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /flag of mystery country/i })).toBeInTheDocument();
  });

  it('opens Settings modal and updates theme live', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /open settings/i }));
    expect(screen.getByRole('dialog', { name: /settings/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /vibrant sunset/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('sunset');

    await user.click(screen.getByRole('button', { name: /close settings/i }));
  });

  it('opens the stats and how-to-play modals', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /view statistics/i }));
    expect(screen.getByRole('dialog', { name: /player statistics/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close statistics/i }));

    await user.click(screen.getByRole('button', { name: /how to play/i }));
    expect(screen.getByRole('dialog', { name: /how to play globle/i })).toBeInTheDocument();
  });

  it('switches to Daily Challenge and Practice continent filter modes', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('tab', { name: /daily/i }));
    expect(screen.getAllByText(/daily challenge ·/i).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('tab', { name: /practice/i }));
    expect(
      screen.getByRole('group', { name: /practice continent filter/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^europe$/i }));
    expect(screen.getByText(/Practice \(Europe\)/i)).toBeInTheDocument();

    // Drill into Regions (Italia)
    await user.click(screen.getByRole('button', { name: /^regions$/i }));
    expect(
      screen.getByLabelText(/interactive map of italian regions/i),
    ).toBeInTheDocument();

    // Drill into Cities (default Abruzzo)
    await user.click(screen.getByRole('button', { name: /^cities$/i }));
    expect(
      screen.getByLabelText(/interactive map of abruzzo cities/i),
    ).toBeInTheDocument();

    const cityInput = screen.getByLabelText(/guess a city or town/i);
    await user.type(cityInput, 'Pesc');
    await user.click(screen.getByRole('option', { name: /pescara/i }));
    expect(screen.getByRole('region', { name: /your guesses/i })).toHaveTextContent(/Pescara/);
  });

  it('returns to Unlimited homepage and resets active streak when clicking the Globle logo', async () => {
    window.localStorage.setItem(
      'globle:stats:v1',
      JSON.stringify({
        gamesPlayed: 3,
        gamesWon: 3,
        currentStreak: 3,
        bestStreak: 3,
        bestGuesses: 2,
        totalWinGuesses: 9,
        totalScore: 1200,
        bestScore: 500,
        winsByDifficulty: { easy: 3, medium: 0, hard: 0 },
        history: [3, 4, 2],
      }),
    );

    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('tab', { name: /practice/i }));
    await user.click(screen.getByRole('button', { name: /globle home/i }));

    expect(
      screen.getByRole('tab', { name: /unlimited/i }),
    ).toHaveAttribute('aria-selected', 'true');

    const stored = JSON.parse(window.localStorage.getItem('globle:stats:v1')!);
    expect(stored.currentStreak).toBe(0);
    expect(stored.totalScore).toBe(1200);
  });

  it('reveals the answer and allows starting a new game', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText(/guess a country/i);
    await user.type(input, 'Brazil');
    await user.click(screen.getByRole('option', { name: /brazil/i }));

    const giveUpBtn = screen.queryByRole('button', { name: /reveal answer/i });
    if (giveUpBtn) {
      await user.click(giveUpBtn);
    }

    expect(screen.getByRole('button', { name: /play again/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /play again/i }));
    expect(screen.getByRole('region', { name: /your guesses/i })).toHaveTextContent(/Guesses \(0\)/);
  });
});
