import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Compass,
  Flag,
  HelpCircle,
  Lock,
  Play,
  RefreshCw,
  Settings,
  Share2,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { Confetti } from './components/Confetti';
import { DifficultyBar } from './components/DifficultyBar';
import { FlagBadge } from './components/FlagBadge';
import { Globe } from './components/Globe';
import { GuessInput } from './components/GuessInput';
import { GuessList } from './components/GuessList';
import { HintPanel } from './components/HintPanel';
import { ModeBar } from './components/ModeBar';
import { SettingsModal } from './components/SettingsModal';
import { StatsModal } from './components/StatsModal';
import { SubPracticePanel } from './components/SubPracticePanel';
import { AVAILABLE_COUNTRY_PACKS, getCountryPack } from './data/packs';
import { loadWorldData } from './data/worldAtlas';
import {
  calculatePotentialScore,
  calculateScoreBreakdown,
  canChangeDifficulty,
  DIFFICULTIES,
  getRemainingGuesses,
} from './lib/difficulty';
import { createGameSnapshot, evaluateGuess } from './lib/game';
import {
  directionArrow,
  directionLabel,
  formatDistance,
  PROXIMITY_TIERS,
  proximityLabel,
} from './lib/geo';
import {
  clearDailyProgress,
  filterCountriesByContinent,
  formatTimeUntilNextDay,
  getTodayKey,
  loadDailyProgress,
  pickDailyCountry,
  saveDailyProgress,
} from './lib/modes';
import { loadSettings, saveSettings, THEMES } from './lib/settings';
import { buildShareText } from './lib/share';
import {
  playGuessSound,
  playHintSound,
  playLoseSound,
  playWinSound,
} from './lib/sound';
import {
  createEmptyStats,
  loadDifficulty,
  loadLastTargetId,
  loadStats,
  recordLoss,
  recordWin,
  saveDifficulty,
  saveLastTargetId,
  saveStats,
} from './lib/storage';
import type {
  AppSettings,
  ContinentFilter,
  CountryFeature,
  DifficultyId,
  GameMode,
  GameSnapshot,
  GameStats,
} from './types/game';
import type { PracticeScope } from './types/packs';

export default function App() {
  const world = useMemo(() => loadWorldData(), []);
  const todayKey = useMemo(() => getTodayKey(), []);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [stats, setStats] = useState<GameStats>(() => loadStats());
  const [mode, setMode] = useState<GameMode>('unlimited');
  const [continentFilter, setContinentFilter] = useState<ContinentFilter>('All');
  const [practiceScope, setPracticeScope] = useState<PracticeScope>('countries');
  const [selectedCountryId, setSelectedCountryId] = useState<string>(
    AVAILABLE_COUNTRY_PACKS[0]!.countryId,
  );
  const [selectedRegionId, setSelectedRegionId] = useState<string>('IT-13'); // Default to Abruzzo!

  const activePack = useMemo(
    () => getCountryPack(selectedCountryId) ?? getCountryPack('380')!,
    [selectedCountryId],
  );
  const activePackRegion = useMemo(
    () =>
      activePack.regionsById.get(selectedRegionId) ??
      activePack.regions[0]!,
    [activePack, selectedRegionId],
  );

  const [unlimitedGame, setUnlimitedGame] = useState<GameSnapshot>(() => {
    const savedDiff = loadDifficulty();
    const previousId = loadLastTargetId();
    const initial = createGameSnapshot(world.countries, savedDiff, previousId);
    saveLastTargetId(initial.target.id);
    return initial;
  });

  const [dailyGame, setDailyGame] = useState<GameSnapshot>(() => {
    const target = pickDailyCountry(world.countries, todayKey);
    const saved = loadDailyProgress(todayKey);
    if (!saved) {
      return {
        difficulty: loadDifficulty(),
        target,
        guesses: [],
        hintsRevealed: 0,
        status: 'playing',
        lastGuessedId: null,
        gaveUp: false,
        roundScore: null,
      };
    }

    const guesses = saved.guessIds
      .map((id, idx) => {
        const c = world.countriesById.get(id);
        return c ? evaluateGuess(c, target, idx + 1) : null;
      })
      .filter((g): g is NonNullable<typeof g> => g !== null);

    return {
      difficulty: saved.difficulty,
      target,
      guesses,
      hintsRevealed: saved.hintsRevealed,
      status: saved.status,
      lastGuessedId: guesses[guesses.length - 1]?.country.id ?? null,
      gaveUp: saved.gaveUp,
      roundScore: saved.roundScore,
    };
  });

  const [practiceGame, setPracticeGame] = useState<GameSnapshot>(() =>
    createGameSnapshot(world.countries, loadDifficulty()),
  );

  const [focusCountry, setFocusCountry] = useState<CountryFeature | null>(null);
  const [showStats, setShowStats] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showNewConfirm, setShowNewConfirm] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [inputResetToken, setInputResetToken] = useState(0);

  // Active game snapshot & pool depend on selected mode
  const game =
    mode === 'daily'
      ? dailyGame
      : mode === 'practice'
        ? practiceGame
        : unlimitedGame;

  const activePool = useMemo(() => {
    if (mode === 'practice') {
      return filterCountriesByContinent(world.countries, continentFilter);
    }
    return world.countries;
  }, [continentFilter, mode, world.countries]);

  const setActiveGame = (updater: (prev: GameSnapshot) => GameSnapshot) => {
    if (mode === 'daily') {
      setDailyGame((prev) => {
        const next = updater(prev);
        saveDailyProgress({
          dateKey: todayKey,
          difficulty: next.difficulty,
          guessIds: next.guesses.map((g) => g.country.id),
          hintsRevealed: next.hintsRevealed,
          status: next.status,
          gaveUp: next.gaveUp,
          roundScore: next.roundScore,
        });
        return next;
      });
    } else if (mode === 'practice') {
      setPracticeGame(updater);
    } else {
      setUnlimitedGame(updater);
    }
  };

  // Apply selected visual theme globally on <html> so CSS variables & backdrops update smoothly.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  const activeTheme = THEMES[settings.theme];
  const diffConfig = DIFFICULTIES[game.difficulty];
  const dailyCompleted =
    dailyGame.status === 'won' || dailyGame.status === 'lost';
  // Practice allows switching difficulty freely; Unlimited & Daily respect streak lock!
  const canSwitchDifficulty =
    mode === 'practice' ? true : canChangeDifficulty(stats);
  const remainingGuesses = getRemainingGuesses(
    game.difficulty,
    game.guesses.length,
  );
  const potentialScore = calculatePotentialScore(
    game.difficulty,
    game.guesses.length,
    game.hintsRevealed,
  );

  const guessedIds = useMemo(
    () => new Set(game.guesses.map((g) => g.country.id)),
    [game.guesses],
  );

  const latestGuess = game.guesses[game.guesses.length - 1] ?? null;
  const isRoundOver = game.status === 'won' || game.status === 'lost';

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const handleSelectMode = (nextMode: GameMode) => {
    setMode(nextMode);
    setFocusCountry(null);
    setCopiedShare(false);
    setInputResetToken((t) => t + 1);
  };

  const handleSelectContinent = (nextContinent: ContinentFilter) => {
    setContinentFilter(nextContinent);
    const pool = filterCountriesByContinent(world.countries, nextContinent);
    const next = createGameSnapshot(pool, practiceGame.difficulty);
    setPracticeGame(next);
    setFocusCountry(null);
    setCopiedShare(false);
    setInputResetToken((t) => t + 1);
  };

  const handleSelectScope = (nextScope: PracticeScope) => {
    setPracticeScope(nextScope);
    setFocusCountry(null);
    setCopiedShare(false);
    setInputResetToken((t) => t + 1);
  };

  const handleSelectCountryPack = (countryId: string) => {
    setSelectedCountryId(countryId);
    const pack = getCountryPack(countryId);
    if (pack && pack.regions.length > 0) {
      setSelectedRegionId(
        pack.regionsById.has('IT-13') ? 'IT-13' : pack.regions[0]!.id,
      );
    }
    setFocusCountry(null);
  };

  const handleSelectDifficulty = (nextDiff: DifficultyId) => {
    if (!canSwitchDifficulty || nextDiff === game.difficulty) return;
    if (mode !== 'practice') {
      saveDifficulty(nextDiff);
    }
    if (mode === 'daily') {
      if (dailyGame.guesses.length === 0 && !dailyCompleted) {
        setActiveGame((prev) => ({ ...prev, difficulty: nextDiff }));
      }
      return;
    }
    const next = createGameSnapshot(activePool, nextDiff, game.target.id);
    if (mode === 'unlimited') {
      saveLastTargetId(next.target.id);
    }
    setActiveGame(() => next);
    setFocusCountry(null);
  };

  const handleGuess = (country: CountryFeature) => {
    if (isRoundOver || guessedIds.has(country.id)) return;

    const record = evaluateGuess(
      country,
      game.target,
      game.guesses.length + 1,
    );
    const nextGuesses = [...game.guesses, record];
    const maxGuesses = DIFFICULTIES[game.difficulty].maxGuesses;
    const outOfGuesses =
      !record.isCorrect && maxGuesses !== null && nextGuesses.length >= maxGuesses;

    setFocusCountry(
      record.isCorrect ? country : outOfGuesses ? game.target : country,
    );

    if (record.isCorrect) {
      playWinSound(settings.soundEnabled);
      const breakdown = calculateScoreBreakdown(
        game.difficulty,
        nextGuesses.length,
        game.hintsRevealed,
      );
      setActiveGame((prev) => ({
        ...prev,
        guesses: nextGuesses,
        status: 'won',
        lastGuessedId: country.id,
        roundScore: breakdown.finalScore,
      }));
      // Practice mode keeps main stats & streak untouched!
      if (mode !== 'practice') {
        setStats((prev) => {
          const updated = recordWin(
            prev,
            nextGuesses.length,
            breakdown.finalScore,
            game.difficulty,
          );
          saveStats(updated);
          return updated;
        });
      }
    } else if (outOfGuesses) {
      playLoseSound(settings.soundEnabled);
      setActiveGame((prev) => ({
        ...prev,
        guesses: nextGuesses,
        status: 'lost',
        lastGuessedId: country.id,
        roundScore: 0,
      }));
      if (mode !== 'practice') {
        setStats((prev) => {
          const updated = recordLoss(prev);
          saveStats(updated);
          return updated;
        });
      }
    } else {
      playGuessSound(record.heat, settings.soundEnabled);
      setActiveGame((prev) => ({
        ...prev,
        guesses: nextGuesses,
        status: 'playing',
        lastGuessedId: country.id,
      }));
    }
  };

  const handleRevealHint = () => {
    if (isRoundOver) return;
    playHintSound(settings.soundEnabled);
    setActiveGame((prev) => ({
      ...prev,
      hintsRevealed: Math.min(5, prev.hintsRevealed + 1),
    }));
  };

  const handleGiveUp = () => {
    if (isRoundOver) return;
    playLoseSound(settings.soundEnabled);
    setActiveGame((prev) => ({
      ...prev,
      status: 'lost',
      gaveUp: true,
      roundScore: 0,
    }));
    setFocusCountry(game.target);
    if (mode !== 'practice') {
      setStats((prev) => {
        const updated = recordLoss(prev);
        saveStats(updated);
        return updated;
      });
    }
  };

  const handlePlayAgain = () => {
    if (mode === 'daily') {
      handleSelectMode('unlimited');
      return;
    }
    const next = createGameSnapshot(activePool, game.difficulty, game.target.id);
    if (mode === 'unlimited') {
      saveLastTargetId(next.target.id);
    }
    setActiveGame(() => next);
    setFocusCountry(null);
    setCopiedShare(false);
  };

  const handleShare = async () => {
    const text = buildShareText(game, mode, todayKey);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  const handleResetStats = () => {
    const empty = createEmptyStats();
    saveStats(empty);
    clearDailyProgress();
    setStats(empty);
  };

  /** Clicking the Globle logo returns to the Unlimited homepage and resets any active streak. */
  const handleGoHome = () => {
    if (stats.currentStreak > 0) {
      setStats((prev) => {
        const updated = { ...prev, currentStreak: 0 };
        saveStats(updated);
        return updated;
      });
    }
    setMode('unlimited');
    setPracticeScope('countries');
    setContinentFilter('All');
    setFocusCountry(null);
    setCopiedShare(false);
    setShowStats(false);
    setShowSettings(false);
    setShowHelp(false);
    setShowNewConfirm(false);
    setInputResetToken((t) => t + 1);
    if (unlimitedGame.guesses.length > 0 || unlimitedGame.status !== 'playing') {
      const next = createGameSnapshot(
        world.countries,
        unlimitedGame.difficulty,
        unlimitedGame.target.id,
      );
      saveLastTargetId(next.target.id);
      setUnlimitedGame(next);
    }
  };

  /** Header "New" action: ends streak, resets all saved stats, and starts a fresh game. */
  const handleConfirmResetNewGame = () => {
    const empty = createEmptyStats();
    saveStats(empty);
    clearDailyProgress();
    setStats(empty);
    const next = createGameSnapshot(
      world.countries,
      unlimitedGame.difficulty,
      unlimitedGame.target.id,
    );
    saveLastTargetId(next.target.id);
    setUnlimitedGame(next);
    setDailyGame({
      difficulty: unlimitedGame.difficulty,
      target: pickDailyCountry(world.countries, todayKey),
      guesses: [],
      hintsRevealed: 0,
      status: 'playing',
      lastGuessedId: null,
      gaveUp: false,
      roundScore: null,
    });
    setMode('unlimited');
    setFocusCountry(null);
    setCopiedShare(false);
    setInputResetToken((t) => t + 1);
    setShowNewConfirm(false);
  };

  return (
    <div className="app-shell">
      <Confetti
        active={game.status === 'won'}
        seedKey={`${mode}-${game.target.id}-${game.guesses.length}`}
      />
      <header className="topbar">
        <div className="brand">
          <button
            type="button"
            className="brand-home-btn"
            aria-label="Globle home — returns to homepage and resets streak"
            title={
              stats.currentStreak > 0
                ? `Return home (resets streak of ${stats.currentStreak})`
                : 'Return to homepage'
            }
            onClick={handleGoHome}
          >
            <span className="brand-dot" aria-hidden="true" />
            <h1>Globle</h1>
          </button>
          <span
            className="diff-header-pill"
            style={{
              backgroundColor: `${diffConfig.accent}1f`,
              borderColor: `${diffConfig.accent}55`,
              color: diffConfig.accent,
            }}
          >
            {!canSwitchDifficulty && <Lock size={11} aria-hidden="true" />}
            {diffConfig.label}
          </span>
        </div>

        <div className="topbar-hud" aria-label="Round metrics">
          <span className="hud-chip hud-score" title="Total score">
            <Trophy size={13} aria-hidden="true" />
            <span>{stats.totalScore.toLocaleString('en-US')} pts</span>
          </span>
          {remainingGuesses !== null && !isRoundOver && (
            <span
              className={`hud-chip${remainingGuesses <= 2 ? ' hud-urgent' : ''}`}
              title="Guesses remaining"
            >
              {remainingGuesses} left
            </span>
          )}
          {!isRoundOver && (
            <span
              className="hud-chip hud-potential"
              title="Score if solved on your next guess"
            >
              +{potentialScore}
            </span>
          )}
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="ghost-btn"
            aria-label="How to play"
            onClick={() => setShowHelp(true)}
          >
            <HelpCircle size={17} />
            <span className="btn-label">Help</span>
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
            aria-label="Open settings"
            onClick={() => setShowSettings(true)}
          >
            <Settings size={17} />
            <span className="btn-label">Settings</span>
          </button>
          <button
            type="button"
            className="ghost-btn"
            aria-label="New game and reset stats"
            title="Ends streak, resets all stats, and starts fresh"
            onClick={() => setShowNewConfirm(true)}
          >
            <RefreshCw size={16} />
            <span className="btn-label">New</span>
          </button>
        </div>
      </header>

      <ModeBar
        mode={mode}
        dailyCompleted={dailyCompleted}
        dailyDateKey={todayKey}
        continentFilter={continentFilter}
        practiceScope={practiceScope}
        selectedCountryId={selectedCountryId}
        selectedRegionId={activePackRegion.id}
        availableRegions={activePack.regions}
        onSelectMode={handleSelectMode}
        onSelectContinent={handleSelectContinent}
        onSelectScope={handleSelectScope}
        onSelectCountry={handleSelectCountryPack}
        onSelectRegion={setSelectedRegionId}
      />

      {mode === 'practice' &&
      (practiceScope === 'regions' || practiceScope === 'cities') ? (
        <SubPracticePanel
          scope={practiceScope}
          pack={activePack}
          activeRegion={activePackRegion}
          difficulty={practiceGame.difficulty}
          theme={activeTheme}
          distanceUnit={settings.distanceUnit}
          soundEnabled={settings.soundEnabled}
          onSelectDifficulty={handleSelectDifficulty}
        />
      ) : (
      <main className="game-layout">
        <section className="globe-column" aria-label="World globe">
          <div className="globe-header-strip">
            {latestGuess && !isRoundOver && (
              <div
                className="latest-banner"
                role="status"
                aria-live="polite"
                style={{ borderLeftColor: latestGuess.color }}
              >
                <span
                  className="latest-swatch"
                  style={{ backgroundColor: latestGuess.color }}
                />
                <FlagBadge
                  iso2={latestGuess.country.iso2}
                  countryName={latestGuess.country.name}
                  size="sm"
                />
                <div className="latest-text">
                  <strong>{latestGuess.country.name}</strong>
                  <span>
                    {latestGuess.isBordering
                      ? `Bordering! 0 ${settings.distanceUnit} away`
                      : `${formatDistance(latestGuess.distanceKm, settings.distanceUnit)} away`}{' '}
                    ·{' '}
                    {proximityLabel(
                      latestGuess.distanceKm,
                      false,
                      latestGuess.isBordering,
                    )}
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

            {!latestGuess && !isRoundOver && (
              <div className="welcome-pill">
                <Sparkles size={14} aria-hidden="true" />
                <span>
                  {mode === 'daily'
                    ? `Daily Challenge · ${diffConfig.label} (${diffConfig.maxGuesses} tries max)`
                    : mode === 'practice'
                      ? `Practice (${continentFilter}) · Doesn't affect streak`
                      : diffConfig.allowGlobeClick
                        ? `Easy mode · Click the globe or type a country (${diffConfig.maxGuesses} tries max)`
                        : `${diffConfig.label} mode · Type a country name (${diffConfig.maxGuesses} tries max)`}
                </span>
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
                      ) : game.gaveUp ? (
                        <>It was {game.target.name}</>
                      ) : (
                        <>Out of tries! It was {game.target.name}</>
                      )}
                    </strong>
                    <span>
                      {mode === 'daily'
                        ? `Daily complete · Next in ${formatTimeUntilNextDay()} · Capital: ${game.target.capital}`
                        : game.status === 'won'
                          ? `${mode === 'practice' ? 'Practice win' : `+${game.roundScore ?? 0} pts`} · ${game.guesses.length} ${game.guesses.length === 1 ? 'guess' : 'guesses'} · Capital: ${game.target.capital}`
                          : `${mode === 'practice' ? 'Try again!' : 'Streak reset'} · Capital: ${game.target.capital}`}
                    </span>
                  </div>
                </div>
                <div className="round-banner-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => void handleShare()}
                  >
                    {copiedShare ? <Check size={15} /> : <Share2 size={15} />}
                    <span>{copiedShare ? 'Copied!' : 'Share'}</span>
                  </button>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={handlePlayAgain}
                  >
                    <Play size={15} />
                    <span>
                      {mode === 'daily' ? 'Play Unlimited' : 'Play again'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <Globe
            allLandFeatures={world.allLandFeatures}
            countries={world.countries}
            guesses={game.guesses}
            focusCountry={focusCountry}
            revealedTargetId={game.status === 'lost' ? game.target.id : null}
            onSelectCountry={handleGuess}
            allowClickGuess={!isRoundOver && diffConfig.allowGlobeClick}
            theme={activeTheme}
            distanceUnit={settings.distanceUnit}
            autoRotate={settings.autoRotate}
            activeContinent={
              mode === 'practice' && practiceScope === 'countries'
                ? continentFilter
                : 'All'
            }
          />

          <div className="heat-legend" aria-label="Proximity color legend">
            {[...PROXIMITY_TIERS].reverse().map((tier) => (
              <div key={tier.id} className="legend-tier" title={tier.label}>
                <span
                  className="legend-swatch"
                  style={{ backgroundColor: tier.color }}
                />
                <span className="legend-label">{tier.shortLabel}</span>
              </div>
            ))}
          </div>
        </section>

        <aside className="side-panel">
          {canSwitchDifficulty && (game.guesses.length === 0 || game.status === 'lost') && (
            <DifficultyBar
              difficulty={game.difficulty}
              canChange={canSwitchDifficulty}
              currentStreak={stats.currentStreak}
              onSelect={handleSelectDifficulty}
            />
          )}

          <GuessInput
            countries={activePool}
            guessedIds={guessedIds}
            disabled={isRoundOver}
            resetToken={inputResetToken}
            onGuess={handleGuess}
          />

          <GuessList
            guesses={game.guesses}
            distanceUnit={settings.distanceUnit}
            onFocusCountry={(country) => setFocusCountry(country)}
            placeholder={
              mode === 'practice' && continentFilter !== 'All'
                ? `Practice ${continentFilter}: type a country in ${continentFilter}!`
                : diffConfig.allowGlobeClick
                  ? 'Type a country name or click directly on the globe to begin.'
                  : `Type a country name to begin (${diffConfig.maxGuesses} tries max — globe clicking is disabled in ${diffConfig.label} mode).`
            }
          />

          <HintPanel
            target={game.target}
            difficulty={game.difficulty}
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
      )}

      {showStats && (
        <StatsModal stats={stats} onClose={() => setShowStats(false)} />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          difficulty={game.difficulty}
          canChangeDifficulty={canSwitchDifficulty}
          currentStreak={stats.currentStreak}
          onUpdateSettings={handleUpdateSettings}
          onSelectDifficulty={handleSelectDifficulty}
          onResetStats={handleResetStats}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showNewConfirm && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm new game and reset"
          onClick={() => setShowNewConfirm(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Start a fresh game?</h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Cancel new game"
                onClick={() => setShowNewConfirm(false)}
              >
                <X size={18} />
              </button>
            </div>
            <p className="panel-empty">
              Clicking <strong>New</strong> will end your current streak, reset
              all saved stats and scores back to zero, and load a brand-new
              mystery country.
            </p>
            <div className="modal-actions-row">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setShowNewConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-solid-btn"
                onClick={handleConfirmResetNewGame}
              >
                Reset &amp; New Game
              </button>
            </div>
          </div>
        </div>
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
                <strong>Modes</strong> — Play <em>Unlimited</em>, the shared{' '}
                <em>Daily Challenge</em> (same country worldwide each day), or{' '}
                <em>Practice</em> filtered by continent.
              </li>
              <li>
                <strong>Easy</strong> — Click directly on the globe or type
                names, max 12 tries, low score (100 base).
              </li>
              <li>
                <strong>Medium</strong> — Type country names only (no globe
                clicking), max 8 tries, solid score (450 base).
              </li>
              <li>
                <strong>Hard</strong> — Type names only, max 6 tries, heavy
                hint penalties (-120 pts each), huge score (1,000 base)!
              </li>
              <li>
                <strong>Color Tiers</strong> — Deep magenta = Bordering (0 km),
                crimson = &lt;250 km, orange = &lt;600 km, amber = &lt;1.2k km,
                yellow = &lt;2.5k km, pale/frost = far away.
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
