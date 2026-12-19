import { X } from 'lucide-react';
import { getAverageGuesses } from '../lib/storage';
import type { GameStats } from '../types/game';

interface StatsModalProps {
  stats: GameStats;
  onClose: () => void;
}

export function StatsModal({ stats, onClose }: StatsModalProps) {
  const winRate =
    stats.gamesPlayed > 0
      ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100)
      : 0;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Player statistics"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Your Stats</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close statistics"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-box">
            <span className="stat-num">{stats.gamesPlayed}</span>
            <span className="stat-lbl">Played</span>
          </div>
          <div className="stat-box">
            <span className="stat-num">{winRate}%</span>
            <span className="stat-lbl">Win Rate</span>
          </div>
          <div className="stat-box">
            <span className="stat-num">{stats.currentStreak}</span>
            <span className="stat-lbl">Streak</span>
          </div>
          <div className="stat-box">
            <span className="stat-num">{stats.bestStreak}</span>
            <span className="stat-lbl">Best Streak</span>
          </div>
          <div className="stat-box">
            <span className="stat-num">{stats.bestGuesses ?? '—'}</span>
            <span className="stat-lbl">Fewest Guesses</span>
          </div>
          <div className="stat-box">
            <span className="stat-num">{getAverageGuesses(stats)}</span>
            <span className="stat-lbl">Avg Guesses</span>
          </div>
        </div>

        <p className="modal-note">
          All stats are saved locally in your browser — no account or database
          needed.
        </p>
      </div>
    </div>
  );
}
