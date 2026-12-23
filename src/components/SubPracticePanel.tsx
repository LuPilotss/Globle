import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownWideNarrow,
  Clock,
  Compass,
  CornerDownLeft,
  Flag,
  Lightbulb,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import { loadPackRegionCities } from '../data/packs';
import { DIFFICULTIES } from '../lib/difficulty';
import { directionArrow, directionLabel, formatDistance } from '../lib/geo';
import type { ThemeDefinition } from '../lib/settings';
import {
  playGuessSound,
  playHintSound,
  playLoseSound,
  playWinSound,
} from '../lib/sound';
import {
  buildCityHints,
  buildRegionHints,
  evaluateCityGuess,
  evaluateRegionGuess,
  getTiersForScope,
  pickRandomItem,
  proximityLabelForScope,
  searchNamedEntities,
  sortSubGuessesByProximity,
} from '../lib/subGame';
import type { DifficultyId, DistanceUnit } from '../types/game';
import type {
  CityMetadata,
  CountryPack,
  RegionFeature,
  SubGuessRecord,
} from '../types/packs';
import { Confetti } from './Confetti';
import { DifficultyBar } from './DifficultyBar';
import { FlagBadge } from './FlagBadge';
import { RegionMap } from './RegionMap';

interface SubPracticePanelProps {
  scope: 'regions' | 'cities';
  pack: CountryPack;
  activeRegion: RegionFeature;
  difficulty: DifficultyId;
  theme: ThemeDefinition;
  distanceUnit: DistanceUnit;
  soundEnabled: boolean;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
}

export function SubPracticePanel({
  scope,
  pack,
  activeRegion,
  difficulty,
  theme,
  distanceUnit,
  soundEnabled,
  onSelectDifficulty,
}: SubPracticePanelProps) {
  const fallbackCities = useMemo(
    () => pack.citiesByRegion.get(activeRegion.id) ?? [],
    [activeRegion.id, pack.citiesByRegion],
  );
  const [cities, setCities] = useState<CityMetadata[]>(fallbackCities);
  const [loadingCities, setLoadingCities] = useState(false);

  // Lazy-load the complete official comuni list (all 7,904 across Italy) when playing Cities.
  useEffect(() => {
    if (scope !== 'cities') return;
    let cancelled = false;
    setLoadingCities(true);
    void loadPackRegionCities(pack.countryId, activeRegion.id)
      .then((loaded) => {
        if (!cancelled && loaded.length > 0) {
          setCities(loaded);
          setTargetId(pickRandomItem(loaded).id);
          setGuesses([]);
          setHintsRevealed(0);
          setStatus('playing');
          setGaveUp(false);
          setFocusCoords(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCities(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeRegion.id, pack.countryId, scope]);

  const [targetId, setTargetId] = useState<string>(() =>
    scope === 'cities'
      ? pickRandomItem(cities).id
      : pickRandomItem(pack.regions).id,
  );
  const [guesses, setGuesses] = useState<SubGuessRecord[]>([]);
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [gaveUp, setGaveUp] = useState(false);
  const [focusCoords, setFocusCoords] = useState<[number, number] | null>(null);
  const [sortMode, setSortMode] = useState<'closest' | 'recent'>('closest');

  // Search input state
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Reset round cleanly whenever scope, pack, region, or difficulty changes.
  useEffect(() => {
    if (scope === 'cities') {
      setCities(fallbackCities);
    }
    const pool: Array<{ id: string }> =
      scope === 'cities' ? fallbackCities : pack.regions;
    if (pool.length === 0) return;
    setTargetId(pickRandomItem(pool).id);
    setGuesses([]);
    setHintsRevealed(0);
    setStatus('playing');
    setGaveUp(false);
    setFocusCoords(null);
    setQuery('');
    setOpen(false);
    setFeedback(null);
  }, [fallbackCities, difficulty, pack.countryId, pack.regions, scope, activeRegion.id]);

  const targetRegion =
    scope === 'regions'
      ? (pack.regionsById.get(targetId) ?? pack.regions[0]!)
      : null;
  const targetCity =
    scope === 'cities'
      ? (cities.find((c) => c.id === targetId) ?? cities[0]!)
      : null;

  const targetName = scope === 'cities' ? targetCity!.name : targetRegion!.name;
  const targetSubtitle =
    scope === 'cities'
      ? `${targetCity!.provinceName} (${targetCity!.province}) · ${targetCity!.kind}`
      : `Capoluogo: ${targetRegion!.capital} · ${targetRegion!.zone}`;

  const diffConfig = DIFFICULTIES[difficulty];
  const isRoundOver = status === 'won' || status === 'lost';
  const guessedIds = useMemo(
    () => new Set(guesses.map((g) => g.id)),
    [guesses],
  );
  const latestGuess = guesses[guesses.length - 1] ?? null;

  const regionSuggestions = useMemo(
    () =>
      scope === 'regions'
        ? searchNamedEntities(pack.regions, query, guessedIds, 7)
        : [],
    [guessedIds, pack.regions, query, scope],
  );

  const citySuggestions = useMemo(
    () =>
      scope === 'cities'
        ? searchNamedEntities(cities, query, guessedIds, 7)
        : [],
    [cities, guessedIds, query, scope],
  );

  const activeSuggestionsCount =
    scope === 'cities' ? citySuggestions.length : regionSuggestions.length;

  const hints = useMemo(() => {
    if (scope === 'cities' && targetCity) return buildCityHints(targetCity);
    if (scope === 'regions' && targetRegion) return buildRegionHints(targetRegion);
    return [];
  }, [scope, targetCity, targetRegion]);

  const submitRegion = (region: RegionFeature) => {
    if (isRoundOver || !targetRegion || guessedIds.has(region.id)) return;
    const record = evaluateRegionGuess(region, targetRegion, guesses.length + 1);
    finishGuess(record, targetRegion.centroid);
  };

  const submitCity = (city: CityMetadata) => {
    if (isRoundOver || !targetCity || guessedIds.has(city.id)) return;
    const record = evaluateCityGuess(city, targetCity, guesses.length + 1);
    finishGuess(record, targetCity.coords);
  };

  const finishGuess = (
    record: SubGuessRecord,
    targetCoords: [number, number],
  ) => {
    const nextGuesses = [...guesses, record];
    const max = diffConfig.maxGuesses;
    const outOfGuesses =
      !record.isCorrect && max !== null && nextGuesses.length >= max;

    setGuesses(nextGuesses);
    setFocusCoords(outOfGuesses ? targetCoords : record.coords);
    setQuery('');
    setActiveIndex(0);
    setOpen(false);
    setFeedback(null);
    inputRef.current?.focus();

    if (record.isCorrect) {
      playWinSound(soundEnabled);
      setStatus('won');
    } else if (outOfGuesses) {
      playLoseSound(soundEnabled);
      setStatus('lost');
    } else {
      playGuessSound(Math.max(0.1, 1 - record.distanceKm / 500), soundEnabled);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRoundOver || !query.trim()) return;

    if (scope === 'regions') {
      const match = regionSuggestions[activeIndex] ?? regionSuggestions[0];
      if (match) {
        submitRegion(match);
        return;
      }
      const already = searchNamedEntities(pack.regions, query, new Set(), 1)[0];
      setFeedback(
        already && guessedIds.has(already.id)
          ? `Already guessed ${already.name}.`
          : 'Region not found. Try Italian or English name.',
      );
    } else {
      const match = citySuggestions[activeIndex] ?? citySuggestions[0];
      if (match) {
        submitCity(match);
        return;
      }
      const already = searchNamedEntities(cities, query, new Set(), 1)[0];
      setFeedback(
        already && guessedIds.has(already.id)
          ? `Already guessed ${already.name}.`
          : 'City or town not found in this region.',
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || activeSuggestionsCount === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % activeSuggestionsCount);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + activeSuggestionsCount) % activeSuggestionsCount,
      );
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const handlePlayAgain = () => {
    const pool: Array<{ id: string }> =
      scope === 'cities' ? cities : pack.regions;
    setTargetId(pickRandomItem(pool, targetId).id);
    setGuesses([]);
    setHintsRevealed(0);
    setStatus('playing');
    setGaveUp(false);
    setFocusCoords(null);
    setQuery('');
    setFeedback(null);
  };

  const handleGiveUp = () => {
    if (isRoundOver) return;
    playLoseSound(soundEnabled);
    setStatus('lost');
    setGaveUp(true);
    setFocusCoords(
      scope === 'cities' ? targetCity!.coords : targetRegion!.centroid,
    );
  };

  const ordered =
    sortMode === 'closest'
      ? sortSubGuessesByProximity(guesses)
      : [...guesses].reverse();

  const tiers = getTiersForScope(scope);

  return (
    <>
      <Confetti
        active={status === 'won'}
        seedKey={`${scope}-${targetId}-${guesses.length}`}
      />
      <main className="game-layout">
        <section className="globe-column" aria-label="Regional map">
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
                <div className="latest-text">
                  <strong>{latestGuess.name}</strong>
                  <span>
                    {latestGuess.isBordering
                      ? `Bordering! 0 ${distanceUnit} away`
                      : `${formatDistance(latestGuess.distanceKm, distanceUnit)} away`}{' '}
                    ·{' '}
                    {proximityLabelForScope(
                      latestGuess.distanceKm,
                      scope,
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
                <FlagBadge iso2={pack.iso2} countryName={pack.name} size="sm" />
                <span>
                  {scope === 'regions'
                    ? `${pack.nativeName} Regions (20) · Practice (${diffConfig.label})`
                    : loadingCities
                      ? `Loading all ${activeRegion.name} comuni...`
                      : `${activeRegion.name} (${cities.length} comuni) · Practice (${diffConfig.label})`}
                </span>
              </div>
            )}

            {isRoundOver && (
              <div
                className={`round-banner${status === 'won' ? ' round-won' : ' round-lost'}`}
                role="status"
                aria-live="polite"
              >
                <div className="round-banner-info">
                  <FlagBadge iso2={pack.iso2} countryName={pack.name} size="lg" />
                  <div>
                    <strong>
                      {status === 'won' ? (
                        <>
                          <Sparkles size={14} aria-hidden="true" /> Found{' '}
                          {targetName}!
                        </>
                      ) : gaveUp ? (
                        <>It was {targetName}</>
                      ) : (
                        <>Out of tries! It was {targetName}</>
                      )}
                    </strong>
                    <span>
                      {status === 'won'
                        ? `Practice win in ${guesses.length} ${guesses.length === 1 ? 'guess' : 'guesses'} · ${targetSubtitle}`
                        : targetSubtitle}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={handlePlayAgain}
                >
                  <Play size={15} />
                  <span>Play again</span>
                </button>
              </div>
            )}
          </div>

          <RegionMap
            mode={scope}
            regions={pack.regions}
            activeRegion={scope === 'cities' ? activeRegion : null}
            cities={cities}
            guesses={guesses}
            focusCoords={focusCoords}
            revealedTargetId={status === 'lost' ? targetId : null}
            allowClickGuess={!isRoundOver && diffConfig.allowGlobeClick}
            theme={theme}
            distanceUnit={distanceUnit}
            onSelectRegion={submitRegion}
            onSelectCity={submitCity}
          />

          <div className="heat-legend" aria-label="Proximity color legend">
            {[...tiers].reverse().map((tier) => (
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
          {guesses.length === 0 && (
            <DifficultyBar
              difficulty={difficulty}
              canChange={true}
              currentStreak={0}
              onSelect={onSelectDifficulty}
            />
          )}

          <div className="guess-input-wrap">
            <form className="guess-form" onSubmit={handleFormSubmit} role="search">
              <Search className="guess-search-icon" size={18} aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                className="guess-input"
                placeholder={
                  isRoundOver
                    ? 'Round complete!'
                    : scope === 'regions'
                      ? `Guess a region in ${pack.nativeName}...`
                      : `Guess a city/town in ${activeRegion.name}...`
                }
                aria-label={
                  scope === 'regions'
                    ? 'Guess a region'
                    : 'Guess a city or town'
                }
                aria-autocomplete="list"
                aria-expanded={open && activeSuggestionsCount > 0}
                value={query}
                disabled={isRoundOver}
                autoComplete="off"
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                  setOpen(true);
                  setFeedback(null);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => {
                  window.setTimeout(() => setOpen(false), 140);
                }}
                onKeyDown={handleKeyDown}
              />
              <button
                type="submit"
                className="guess-submit-btn"
                disabled={isRoundOver || !query.trim()}
                aria-label="Submit guess"
              >
                <CornerDownLeft size={16} />
                <span>Guess</span>
              </button>
            </form>

            {open && activeSuggestionsCount > 0 && !isRoundOver && (
              <ul className="suggestions-list" role="listbox">
                {scope === 'regions'
                  ? regionSuggestions.map((region, idx) => (
                      <li
                        key={region.id}
                        role="option"
                        aria-selected={idx === activeIndex}
                        className={`suggestion-item${idx === activeIndex ? ' active' : ''}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          submitRegion(region);
                        }}
                      >
                        <span className="suggestion-name">{region.name}</span>
                        <span className="suggestion-continent">{region.zone}</span>
                      </li>
                    ))
                  : citySuggestions.map((city, idx) => (
                      <li
                        key={city.id}
                        role="option"
                        aria-selected={idx === activeIndex}
                        className={`suggestion-item${idx === activeIndex ? ' active' : ''}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          submitCity(city);
                        }}
                      >
                        <span className="suggestion-main">
                          <span className="prov-badge">{city.province}</span>
                          <span className="suggestion-name">{city.name}</span>
                        </span>
                        <span className="suggestion-continent">{city.kind}</span>
                      </li>
                    ))}
              </ul>
            )}

            {feedback && (
              <p className="input-feedback" role="status">
                {feedback}
              </p>
            )}
          </div>

          <section className="panel-card guess-list-card" aria-label="Your guesses">
            <div className="panel-header">
              <h2 className="panel-title">Guesses ({guesses.length})</h2>
              {guesses.length > 1 && (
                <button
                  type="button"
                  className="text-toggle-btn"
                  onClick={() =>
                    setSortMode((prev) =>
                      prev === 'closest' ? 'recent' : 'closest',
                    )
                  }
                >
                  {sortMode === 'closest' ? (
                    <>
                      <ArrowDownWideNarrow size={14} />
                      <span>Closest</span>
                    </>
                  ) : (
                    <>
                      <Clock size={14} />
                      <span>Recent</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {ordered.length === 0 ? (
              <p className="panel-empty">
                {scope === 'regions'
                  ? `Type an Italian region name (or English alias like "Tuscany")${diffConfig.allowGlobeClick ? ' or click the map!' : '.'}`
                  : `Type a city, town, or borgo in ${activeRegion.name}${diffConfig.allowGlobeClick ? ' or click a pin on the map!' : '.'}`}
              </p>
            ) : (
              <ul className="guess-list">
                {ordered.map((guess) => (
                  <li key={guess.id}>
                    <button
                      type="button"
                      className={`guess-row${guess.isCorrect ? ' guess-row-correct' : ''}`}
                      onClick={() => setFocusCoords(guess.coords)}
                    >
                      <span
                        className="guess-swatch"
                        style={{ backgroundColor: guess.color }}
                        aria-hidden="true"
                      />
                      <span className="guess-row-main">
                        <span className="guess-country-name">{guess.name}</span>
                        <span className="guess-proximity-tag">
                          {proximityLabelForScope(
                            guess.distanceKm,
                            scope,
                            guess.isCorrect,
                            guess.isBordering,
                          )}{' '}
                          · {guess.subtitle}
                        </span>
                      </span>
                      <span className="guess-row-meta">
                        {guess.isCorrect ? (
                          <span className="guess-win-badge">Exact</span>
                        ) : (
                          <>
                            <span className="guess-distance">
                              {guess.isBordering
                                ? `0 ${distanceUnit}`
                                : formatDistance(guess.distanceKm, distanceUnit)}
                            </span>
                            <span
                              className="guess-direction"
                              aria-label={`Direction ${directionLabel(guess.direction)}`}
                            >
                              <span className="dir-arrow">
                                {directionArrow(guess.direction)}
                              </span>
                              <span>{guess.direction}</span>
                            </span>
                          </>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel-card" aria-label="Hints">
            <div className="panel-header">
              <h2 className="panel-title">
                <Lightbulb size={15} aria-hidden="true" />
                Hints
              </h2>
              <span className="panel-count">
                {hintsRevealed}/{hints.length}
              </span>
            </div>

            {hintsRevealed > 0 ? (
              <ul className="hint-list">
                {hints.slice(0, hintsRevealed).map((hint) => (
                  <li key={hint.id} className="hint-item">
                    <span className="hint-label">{hint.label}</span>
                    <span className="hint-value">{hint.value}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="panel-empty">
                Unlock progressive clues without affecting your main streak.
              </p>
            )}

            {hintsRevealed < hints.length && !isRoundOver && (
              <button
                type="button"
                className="secondary-btn full-width"
                onClick={() => {
                  playHintSound(soundEnabled);
                  setHintsRevealed((h) => Math.min(hints.length, h + 1));
                }}
              >
                <Lightbulb size={15} />
                <span>
                  {hintsRevealed === 0
                    ? 'Get first hint'
                    : `Reveal ${hints[hintsRevealed]!.label.toLowerCase()}`}
                </span>
              </button>
            )}
          </section>

          {!isRoundOver && guesses.length > 0 && (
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
    </>
  );
}
