import { CalendarDays, CheckCircle2, Globe2, GraduationCap } from 'lucide-react';
import { CONTINENT_FILTERS } from '../lib/modes';
import type { ContinentFilter, GameMode } from '../types/game';

interface ModeBarProps {
  mode: GameMode;
  dailyCompleted: boolean;
  dailyDateKey: string;
  continentFilter: ContinentFilter;
  onSelectMode: (mode: GameMode) => void;
  onSelectContinent: (continent: ContinentFilter) => void;
}

export function ModeBar({
  mode,
  dailyCompleted,
  dailyDateKey,
  continentFilter,
  onSelectMode,
  onSelectContinent,
}: ModeBarProps) {
  return (
    <div className="mode-bar-wrap">
      <div className="mode-bar" role="tablist" aria-label="Game mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'unlimited'}
          className={`mode-tab${mode === 'unlimited' ? ' active' : ''}`}
          onClick={() => onSelectMode('unlimited')}
        >
          <Globe2 size={14} aria-hidden="true" />
          <span>Unlimited</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'daily'}
          className={`mode-tab${mode === 'daily' ? ' active' : ''}`}
          onClick={() => onSelectMode('daily')}
        >
          <CalendarDays size={14} aria-hidden="true" />
          <span>Daily</span>
          {dailyCompleted && (
            <CheckCircle2
              size={13}
              className="daily-done-icon"
              aria-label="Daily completed"
            />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'practice'}
          className={`mode-tab${mode === 'practice' ? ' active' : ''}`}
          onClick={() => onSelectMode('practice')}
        >
          <GraduationCap size={14} aria-hidden="true" />
          <span>Practice</span>
        </button>
      </div>

      {mode === 'daily' && (
        <span className="mode-badge-meta">Daily Challenge · {dailyDateKey}</span>
      )}

      {mode === 'practice' && (
        <div
          className="continent-strip"
          role="group"
          aria-label="Practice continent filter"
        >
          {CONTINENT_FILTERS.map((continent) => (
            <button
              key={continent}
              type="button"
              className={`continent-chip${continentFilter === continent ? ' active' : ''}`}
              aria-pressed={continentFilter === continent}
              onClick={() => onSelectContinent(continent)}
            >
              {continent}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
