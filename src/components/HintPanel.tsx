import { Lightbulb } from 'lucide-react';
import { buildHints } from '../lib/game';
import type { CountryFeature } from '../types/game';
import { FlagBadge } from './FlagBadge';

interface HintPanelProps {
  target: CountryFeature;
  hintsRevealed: number;
  disabled: boolean;
  onRevealHint: () => void;
}

export function HintPanel({
  target,
  hintsRevealed,
  disabled,
  onRevealHint,
}: HintPanelProps) {
  const hints = buildHints(target);
  const visibleHints = hints.slice(0, hintsRevealed);
  const hasMore = hintsRevealed < hints.length;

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
          className="secondary-btn full-width"
          onClick={onRevealHint}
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
  );
}
