import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { searchCountries } from '../lib/game';
import type { CountryFeature } from '../types/game';
import { FlagBadge } from './FlagBadge';

interface GuessInputProps {
  countries: CountryFeature[];
  guessedIds: ReadonlySet<string>;
  disabled: boolean;
  /** Increment to clear unsubmitted search text on mode switch or reset. */
  resetToken?: number;
  onGuess: (country: CountryFeature) => void;
}

export function GuessInput({
  countries,
  guessedIds,
  disabled,
  resetToken = 0,
  onGuess,
}: GuessInputProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setQuery('');
    setActiveIndex(0);
    setOpen(false);
    setFeedback(null);
  }, [resetToken]);

  const suggestions = useMemo(
    () => searchCountries(countries, query, guessedIds, 7),
    [countries, query, guessedIds],
  );

  const submitCountry = (country: CountryFeature) => {
    onGuess(country);
    setQuery('');
    setActiveIndex(0);
    setOpen(false);
    setFeedback(null);
    inputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    if (!query.trim()) return;

    const match = suggestions[activeIndex] ?? suggestions[0];
    if (match) {
      submitCountry(match);
      return;
    }

    const alreadyGuessed = searchCountries(countries, query, new Set(), 1)[0];
    if (alreadyGuessed && guessedIds.has(alreadyGuessed.id)) {
      setFeedback(`Already guessed ${alreadyGuessed.name}.`);
    } else {
      setFeedback('Country not found. Try another name.');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + suggestions.length) % suggestions.length,
      );
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="guess-input-wrap">
      <form className="guess-form" onSubmit={handleSubmit} role="search">
        <Search className="guess-search-icon" size={18} aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          className="guess-input"
          placeholder={disabled ? 'Round complete!' : 'Guess any country...'}
          aria-label="Guess a country"
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          aria-controls="country-suggestions"
          value={query}
          disabled={disabled}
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
          disabled={disabled || !query.trim()}
          aria-label="Submit guess"
        >
          <CornerDownLeft size={16} />
          <span>Guess</span>
        </button>
      </form>

      {open && suggestions.length > 0 && !disabled && (
        <ul
          id="country-suggestions"
          className="suggestions-list"
          role="listbox"
          aria-label="Country suggestions"
        >
          {suggestions.map((country, idx) => (
            <li
              key={country.id}
              role="option"
              aria-selected={idx === activeIndex}
              className={`suggestion-item${idx === activeIndex ? ' active' : ''}`}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseDown={(e) => {
                e.preventDefault();
                submitCountry(country);
              }}
            >
              <span className="suggestion-main">
                <FlagBadge
                  iso2={country.iso2}
                  countryName={country.name}
                  size="sm"
                />
                <span className="suggestion-name">{country.name}</span>
              </span>
              <span className="suggestion-continent">{country.continent}</span>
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
  );
}
