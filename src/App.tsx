import { useMemo, useState } from 'react';
import {
  BarChart3,
  Compass,
  Flag,
  HelpCircle,
  Play,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { FlagBadge } from './components/FlagBadge';
import { GuessInput } from './components/GuessInput';
import { GuessList } from './components/GuessList';
import { Globe } from './components/Globe';
import { HintPanel } from './components/HintPanel';
import { StatsModal } from './components/StatsModal';
import { loadWorldData } from './data/worldAtlas';
import { createGameSnapshot, evaluateGuess } from './lib/game';
import {
  directionArrow,
  directionLabel,
  formatDistance,
  proximityLabel,
} from './lib/geo';
import {
  loadLastTargetId,
  loadStats,
  recordGiveUp,
  recordWin,
  saveLastTargetId,
  saveStats,
} from './lib/storage';
import type { CountryFeature, GameSnapshot, GameStats } from './types/game';

export default function App() {
  const world = useMemo(() => loadWorldData(), []);

  const [game, setGame] = useState<GameSnapshot>(() => {
    const previousId = loadLastTargetId();
    const initial = createGameSnapshot(world.countries, 'easy', previousId);
    saveLastTargetId(initial.target.id);
    return initial;
  });

  const [stats, setStats] = useState<GameStats>(() => loadStats());
  const [focusCountry, setFocusCountry] = useState<CountryFeature | null>(null);
  const [showStats, setShowStats] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const guessedIds = useMemo(
    () => new Set(game.guesses.map((g) => g.country.id)),
    [game.guesses],
  );

  const latestGuess = game.guesses[game.guesses.length - 1] ?? null;
  const isRoundOver = game.status === 'won' || game.gaveUp;

  const handleGuess = (country: CountryFeature) => {
    if (isRoundOver || guessedIds.has(country.id)) return;

    const record = evaluateGuess(
      country,
      game.target,
      game.guesses.length + 1,
    );
    const nextGuesses = [...game.guesses, record];

    setFocusCountry(country);
    setGame((prev) => ({
      ...prev,
      guesses: nextGuesses,
      status: record.isCorrect ? 'won' : 'playing',
      lastGuessedId: country.id,
    }));

    if (record.isCorrect) {
      setStats((prev) => {
        const updated = recordWin(prev, nextGuesses.length);
        saveStats(updated);
        return updated;
      });
    }
  };

  const handleRevealHint = () => {
    if (isRoundOver) return;
    setGame((prev) => ({
      ...prev,
      hintsRevealed: Math.min(5, prev.hintsRevealed + 1),
    }));
  };

  const handleGiveUp = () => {
    if (isRoundOver) return;
    setGame((prev) => ({
      ...prev,
      gaveUp: true,
    }));
    setFocusCountry(game.target);
    setStats((prev) => {
      const updated = recordGiveUp(prev);
      saveStats(updated);
      return updated;
    });
  };

  const handleNewGame = () => {
    const next = createGameSnapshot(world.countries, game.difficulty, game.target.id);
    saveLastTargetId(next.target.id);
    setGame(next);
    setFocusCountry(null);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-dot" aria-hidden="true" />
          <h1>Globle</h1>
          <span className="brand-tag">Unlimited</span>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="ghost-btn"
            aria-label="How to play"
            onClick={() => setShowHelp(true)}
          >
            <HelpCircle size={17} />
            <span className="btn-label">How to play</span>
          </button>
          <button
            type="button"
            className="ghost-btn"
            aria-label="View statistics"
            onClick={() => setShowStats(true)}
          >
            <BarChart3 size={17} />
            <span className="btn-label">Stats</span>
          </button>
          <button
            type="button"
            className="ghost-btn"
            aria-label="New country"
            onClick={handleNewGame}
          >
            <RefreshCw size={16} />
            <span className="btn-label">New</span>
          </button>
        </div>
      </header>

      <main className="game-layout">
        <section className="globe-column" aria-label="World globe">
          <div className="globe-header-strip">
            {latestGuess && !isRoundOver && (
              <div
                className="latest-banner"
                role="status"
                aria-live="polite"
                style={{ borderColor: latestGuess.color }}
              >
                <span
                  className="latest-swatch"
                  style={{ backgroundColor: latestGuess.color }}
                />
                <div className="latest-text">
                  <strong>{latestGuess.country.name}</strong>
                  <span>
                    {latestGuess.isBordering
                      ? 'Bordering! 0 km away'
                      : `${formatDistance(latestGuess.distanceKm)} away`}{' '}
                    · {proximityLabel(latestGuess.distanceKm, false, latestGuess.isBordering)}
                  </span>
                </div>
                <div
                  className="latest-compass"
                  aria-label={`Head ${directionLabel(latestGuess.direction)}`}
                >
                  <Compass size={14} aria-hidden="true" />
                  <span className="dir-arrow">
                    {directionArrow(latestGuess.direction)}
                  </span>
                  <span>{latestGuess.direction}</span>
                </div>
              </div>
            )}

            {isRoundOver && (
              <div
                className={`round-banner${game.status === 'won' ? ' round-won' : ' round-lost'}`}
                role="status"
                aria-live="polite"
              >
                <div className="round-banner-info">
                  <FlagBadge
                    iso2={game.target.iso2}
                    countryName={game.target.name}
                    size="lg"
                  />
                  <div>
                    <strong>
                      {game.status === 'won' ? (
                        <>
                          <Sparkles size={14} aria-hidden="true" /> Found{' '}
                          {game.target.name}!
                        </>
                      ) : (
                        <>It was {game.target.name}</>
                      )}
                    </strong>
                    <span>
                      {game.status === 'won'
                        ? `Solved in ${game.guesses.length} ${game.guesses.length === 1 ? 'guess' : 'guesses'} · Capital: ${game.target.capital}`
                        : `Capital: ${game.target.capital} · ${game.target.continent}`}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={handleNewGame}
                >
                  <Play size={15} />
                  <span>Play again</span>
                </button>
              </div>
            )}
          </div>

          <Globe
            allLandFeatures={world.allLandFeatures}
            countries={world.countries}
            guesses={game.guesses}
            focusCountry={focusCountry}
            revealedTargetId={game.gaveUp ? game.target.id : null}
            onSelectCountry={handleGuess}
            interactive={!isRoundOver}
          />

          <div className="heat-legend" aria-label="Proximity color legend">
            <span>Far</span>
            <div className="heat-bar" />
            <span>Close</span>
          </div>
        </section>

        <aside className="side-panel">
          <GuessInput
            countries={world.countries}
            guessedIds={guessedIds}
            disabled={isRoundOver}
            onGuess={handleGuess}
          />

          <GuessList
            guesses={game.guesses}
            onFocusCountry={(country) => setFocusCountry(country)}
          />

          <HintPanel
            target={game.target}
            hintsRevealed={game.hintsRevealed}
            disabled={isRoundOver}
            onRevealHint={handleRevealHint}
          />

          {!isRoundOver && game.guesses.length > 0 && (
            <button
              type="button"
              className="giveup-btn"
              onClick={handleGiveUp}
            >
              <Flag size={14} />
              <span>Reveal answer</span>
            </button>
          )}
        </aside>
      </main>

      {showStats && (
        <StatsModal stats={stats} onClose={() => setShowStats(false)} />
      )}

      {showHelp && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="How to play Globle"
          onClick={() => setShowHelp(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>How to play</h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close instructions"
                onClick={() => setShowHelp(false)}
              >
                <X size={18} />
              </button>
            </div>
            <ul className="help-list">
              <li>
                <strong>Guess the mystery country</strong> — type any name or
                click directly on the 3D globe. You have unlimited tries.
              </li>
              <li>
                <strong>Color = proximity</strong> — light pale countries are
                far away; deep crimson countries are right next door.
              </li>
              <li>
                <strong>Distance &amp; direction</strong> — every guess shows
                how many km off you are (border-to-border) and which compass
                direction to head.
              </li>
              <li>
                <strong>Progressive hints</strong> — reveal continent, region,
                first letter, capital, and flag anytime you need a nudge.
              </li>
              <li>
                <strong>Endless play</strong> — every reload and every{' '}
                <em>Play again</em> picks a brand-new country.
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
