import { Trophy, X } from 'lucide-react';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../lib/difficulty';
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

  const recentHistory = stats.history.slice(-10);
  const maxHist = Math.max(1, ...recentHistory);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Player statistics"
      onClick={onClose}
    >
      <div
        className="modal-card modal-card-wide"
        onClick={(e) => e.stopPropagation()}
      >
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

        <div className="score-hero-row">
          <div className="score-hero-card">
            <Trophy size={18} aria-hidden="true" />
            <div>
              <strong>{stats.totalScore.toLocaleString('en-US')}</strong>
              <span>Total Score</span>
            </div>
          </div>
          <div className="score-hero-card">
            <span className="score-star" aria-hidden="true">
              ★
            </span>
            <div>
              <strong>{stats.bestScore.toLocaleString('en-US')}</strong>
              <span>Best Round</span>
            </div>
          </div>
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

        <div className="stats-diff-row">
          {DIFFICULTY_ORDER.map((id) => {
            const cfg = DIFFICULTIES[id];
            return (
              <div key={id} className="stats-diff-chip">
                <span
                  className="diff-dot"
                  style={{ backgroundColor: cfg.accent }}
                  aria-hidden="true"
                />
                <span>{cfg.label}</span>
                <strong>{stats.winsByDifficulty[id]}</strong>
              </div>
            );
          })}
        </div>

        {recentHistory.length > 0 && (
          <div className="stats-history">
            <span className="settings-heading">Recent Win Guesses</span>
            <div className="history-bars" aria-label="Recent win guess counts">
              {recentHistory.map((count, idx) => (
                <div key={`${idx}-${count}`} className="history-bar-col">
                  <span className="history-bar-val">{count}</span>
                  <div
                    className="history-bar-fill"
                    style={{
                      height: `${Math.max(16, Math.round((count / maxHist) * 64))}px`,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="modal-note">
          All stats and scores are saved locally in your browser — no account or
          database needed.
        </p>
      </div>
    </div>
  );
}
