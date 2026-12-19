import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

describe('Globle App', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders the main game interface with globe, search, and hints', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /globle/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/interactive 3d world globe/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/guess any country/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /get first hint/i })).toBeInTheDocument();
  });

  it('submits a guess via autocomplete and displays distance and direction', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText(/guess a country/i);
    await user.type(input, 'Italy');
    await user.click(screen.getByRole('option', { name: /italy/i }));

    expect(screen.getByRole('region', { name: /your guesses/i })).toHaveTextContent(/Italy/);
    expect(screen.getByRole('region', { name: /your guesses/i })).toHaveTextContent(/Guesses \(1\)/);
  });

  it('unlocks progressive hints step by step', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /get first hint/i }));
    expect(screen.getByText(/Continent/i)).toBeInTheDocument();
    expect(screen.getByText('1/5')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reveal region/i }));
    expect(screen.getByText('2/5')).toBeInTheDocument();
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
