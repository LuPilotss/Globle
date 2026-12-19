import { Flame, Lock, MousePointerClick, Shield } from 'lucide-react';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../lib/difficulty';
import type { DifficultyId } from '../types/game';

interface DifficultyBarProps {
  difficulty: DifficultyId;
  canChange: boolean;
  currentStreak: number;
  onSelect: (id: DifficultyId) => void;
}

const MODE_ICONS = {
  easy: MousePointerClick,
  medium: Shield,
  hard: Flame,
} as const;

export function DifficultyBar({
  difficulty,
  canChange,
  currentStreak,
  onSelect,
}: DifficultyBarProps) {
  return (
    <section className="panel-card diff-bar-card" aria-label="Difficulty mode">
      <div className="panel-header">
        <h2 className="panel-title">Difficulty</h2>
        {!canChange ? (
          <span className="lock-pill">
            <Lock size={11} aria-hidden="true" />
            Streak {currentStreak}
          </span>
        ) : (
          <span className="panel-count">Pick your mode</span>
        )}
      </div>

      <div className="diff-segment-row">
        {DIFFICULTY_ORDER.map((id) => {
          const cfg = DIFFICULTIES[id];
          const Icon = MODE_ICONS[id];
          const active = difficulty === id;
          const disabled = !canChange && !active;

          return (
            <button
              key={id}
              type="button"
              className={`diff-seg-btn${active ? ' active' : ''}`}
              style={
                active
                  ? {
                      borderColor: cfg.accent,
                      background: `${cfg.accent}1f`,
                    }
                  : undefined
              }
              disabled={disabled}
              aria-pressed={active}
              title={
                disabled
                  ? 'Finish or lose your current streak to switch difficulty'
                  : cfg.tagline
              }
              onClick={() => onSelect(id)}
            >
              <Icon
                size={14}
                style={{ color: active ? cfg.accent : undefined }}
                aria-hidden="true"
              />
              <span>{cfg.label}</span>
            </button>
          );
        })}
      </div>

      <p className="diff-tagline">
        {DIFFICULTIES[difficulty].tagline}
      </p>
    </section>
  );
}
