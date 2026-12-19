import { Lightbulb } from 'lucide-react';
import { DIFFICULTIES } from '../lib/difficulty';
import { buildHints } from '../lib/game';
import type { CountryFeature, DifficultyId } from '../types/game';
import { FlagBadge } from './FlagBadge';

interface HintPanelProps {
  target: CountryFeature;
  difficulty: DifficultyId;
  hintsRevealed: number;
  disabled: boolean;
  onRevealHint: () => void;
}

export function HintPanel({
  target,
  difficulty,
  hintsRevealed,
  disabled,
  onRevealHint,
}: HintPanelProps) {
  const hints = buildHints(target);
  const visibleHints = hints.slice(0, hintsRevealed);
  const hasMore = hintsRevealed < hints.length;
  const penalty = DIFFICULTIES[difficulty].hintPenalty;

  return (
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

      {visibleHints.length > 0 ? (
        <ul className="hint-list">
          {visibleHints.map((hint) => (
            <li key={hint.id} className="hint-item">
              <span className="hint-label">{hint.label}</span>
              <span className="hint-value">
                {hint.id === 'flag' ? (
                  <FlagBadge
                    iso2={target.iso2}
                    countryName="mystery country"
                    size="md"
                  />
                ) : (
                  hint.value
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="panel-empty">
          Stuck? Unlock progressive clues without ending your streak.
        </p>
      )}

      {hasMore && !disabled && (
        <button
          type="button"
          className="secondary-btn full-width hint-action-btn"
          onClick={onRevealHint}
        >
          <span className="hint-btn-left">
            <Lightbulb size={15} />
            <span>
              {hintsRevealed === 0
                ? 'Get first hint'
                : `Reveal ${hints[hintsRevealed]!.label.toLowerCase()}`}
            </span>
          </span>
          <span className={`hint-cost${difficulty === 'hard' ? ' hard' : ''}`}>
            -{penalty} pts
          </span>
        </button>
      )}
    </section>
  );
}
