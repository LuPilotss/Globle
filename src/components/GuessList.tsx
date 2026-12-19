import { useState } from 'react';
import { ArrowDownWideNarrow, Clock } from 'lucide-react';
import { sortGuessesByProximity } from '../lib/game';
import {
  directionArrow,
  directionLabel,
  formatDistance,
  proximityLabel,
} from '../lib/geo';
import type {
  CountryFeature,
  DistanceUnit,
  GuessRecord,
} from '../types/game';
import { FlagBadge } from './FlagBadge';

interface GuessListProps {
  guesses: GuessRecord[];
  distanceUnit: DistanceUnit;
  onFocusCountry: (country: CountryFeature) => void;
  placeholder?: string;
}

export function GuessList({
  guesses,
  distanceUnit,
  onFocusCountry,
  placeholder,
}: GuessListProps) {
  const [sortMode, setSortMode] = useState<'closest' | 'recent'>('closest');

  const ordered =
    sortMode === 'closest'
      ? sortGuessesByProximity(guesses)
      : [...guesses].reverse();

  return (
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
          {placeholder ??
            'Type a country name or click directly on the globe to begin.'}
        </p>
      ) : (
        <ul className="guess-list">
          {ordered.map((guess) => {
            const label = proximityLabel(
              guess.distanceKm,
              guess.isCorrect,
              guess.isBordering,
            );
            return (
              <li key={guess.country.id}>
                <button
                  type="button"
                  className={`guess-row${guess.isCorrect ? ' guess-row-correct' : ''}`}
                  onClick={() => onFocusCountry(guess.country)}
                >
                  <span
                    className="guess-swatch"
                    style={{ backgroundColor: guess.color }}
                    aria-hidden="true"
                  />
                  <FlagBadge
                    iso2={guess.country.iso2}
                    countryName={guess.country.name}
                    size="sm"
                  />
                  <span className="guess-row-main">
                    <span className="guess-country-name">
                      {guess.country.name}
                    </span>
                    <span className="guess-proximity-tag">{label}</span>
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
                          title={`Head ${directionLabel(guess.direction)}`}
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
            );
          })}
        </ul>
      )}
    </section>
  );
}
