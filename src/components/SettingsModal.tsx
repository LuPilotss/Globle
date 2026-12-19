import { useState } from 'react';
import {
  Check,
  Compass,
  Lock,
  Palette,
  RotateCw,
  Ruler,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
} from '../lib/difficulty';
import { THEME_ORDER, THEMES } from '../lib/settings';
import type {
  AppSettings,
  DifficultyId,
  DistanceUnit,
  ThemeId,
} from '../types/game';

interface SettingsModalProps {
  settings: AppSettings;
  difficulty: DifficultyId;
  canChangeDifficulty: boolean;
  currentStreak: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSelectDifficulty: (difficulty: DifficultyId) => void;
  onResetStats: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  difficulty,
  canChangeDifficulty,
  currentStreak,
  onUpdateSettings,
  onSelectDifficulty,
  onResetStats,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleTheme = (theme: ThemeId) => onUpdateSettings({ theme });
  const handleUnit = (distanceUnit: DistanceUnit) =>
    onUpdateSettings({ distanceUnit });

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={onClose}
    >
      <div
        className="modal-card modal-card-wide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Settings</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close settings"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        {/* Themes */}
        <section className="settings-section">
          <h3 className="settings-heading">
            <Palette size={15} aria-hidden="true" />
            Theme
          </h3>
          <div className="theme-grid">
            {THEME_ORDER.map((id) => {
              const t = THEMES[id];
              const active = settings.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`theme-card${active ? ' active' : ''}`}
                  aria-pressed={active}
                  onClick={() => handleTheme(id)}
                >
                  <span className="theme-swatches" aria-hidden="true">
                    {t.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="theme-swatch-dot"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  <span className="theme-name">{t.label}</span>
                  {active && (
                    <span className="theme-check" aria-hidden="true">
                      <Check size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Difficulty */}
        <section className="settings-section">
          <div className="settings-heading-row">
            <h3 className="settings-heading">Difficulty</h3>
            {!canChangeDifficulty && (
              <span className="lock-pill">
                <Lock size={12} aria-hidden="true" />
                Locked (streak: {currentStreak})
              </span>
            )}
          </div>
          <div className="difficulty-mini-grid">
            {DIFFICULTY_ORDER.map((id) => {
              const cfg = DIFFICULTIES[id];
              const active = difficulty === id;
              const disabled = !canChangeDifficulty && !active;
              return (
                <button
                  key={id}
                  type="button"
                  className={`diff-mini-btn${active ? ' active' : ''}`}
                  style={
                    active
                      ? {
                          borderColor: cfg.accent,
                          boxShadow: `0 0 0 2px ${cfg.accent}33`,
                        }
                      : undefined
                  }
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => onSelectDifficulty(id)}
                >
                  <span
                    className="diff-dot"
                    style={{ backgroundColor: cfg.accent }}
                    aria-hidden="true"
                  />
                  <strong>{cfg.label}</strong>
                  <span className="diff-mini-meta">
                    {cfg.maxGuesses === null
                      ? 'Unlimited'
                      : `${cfg.maxGuesses} tries`}
                  </span>
                </button>
              );
            })}
          </div>
          {!canChangeDifficulty && (
            <p className="settings-note">
              You can switch difficulty again once your winning streak ends.
            </p>
          )}
        </section>

        {/* Preferences */}
        <section className="settings-section">
          <h3 className="settings-heading">Preferences</h3>

          <div className="settings-row">
            <span className="settings-row-label">
              <Ruler size={15} aria-hidden="true" />
              Distance unit
            </span>
            <div className="segmented">
              <button
                type="button"
                className={settings.distanceUnit === 'km' ? 'active' : ''}
                aria-pressed={settings.distanceUnit === 'km'}
                onClick={() => handleUnit('km')}
              >
                km
              </button>
              <button
                type="button"
                className={settings.distanceUnit === 'mi' ? 'active' : ''}
                aria-pressed={settings.distanceUnit === 'mi'}
                onClick={() => handleUnit('mi')}
              >
                mi
              </button>
            </div>
          </div>

          <div className="settings-row">
            <span className="settings-row-label">
              {settings.soundEnabled ? (
                <Volume2 size={15} aria-hidden="true" />
              ) : (
                <VolumeX size={15} aria-hidden="true" />
              )}
              Sound effects
            </span>
            <button
              type="button"
              className={`toggle-pill${settings.soundEnabled ? ' on' : ''}`}
              role="switch"
              aria-checked={settings.soundEnabled}
              aria-label="Toggle sound effects"
              onClick={() =>
                onUpdateSettings({ soundEnabled: !settings.soundEnabled })
              }
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="settings-row">
            <span className="settings-row-label">
              <RotateCw size={15} aria-hidden="true" />
              Auto-rotate globe at start
            </span>
            <button
              type="button"
              className={`toggle-pill${settings.autoRotate ? ' on' : ''}`}
              role="switch"
              aria-checked={settings.autoRotate}
              aria-label="Toggle globe auto-rotation"
              onClick={() =>
                onUpdateSettings({ autoRotate: !settings.autoRotate })
              }
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="settings-row">
            <span className="settings-row-label">
              <Compass size={15} aria-hidden="true" />
              Directional country shading (EXP)
            </span>
            <button
              type="button"
              className={`toggle-pill${settings.directionalShading ? ' on' : ''}`}
              role="switch"
              aria-checked={settings.directionalShading}
              aria-label="Toggle directional country shading"
              onClick={() =>
                onUpdateSettings({
                  directionalShading: !settings.directionalShading,
                })
              }
            >
              <span className="toggle-knob" />
            </button>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="settings-section settings-danger">
          {!confirmReset ? (
            <button
              type="button"
              className="danger-outline-btn"
              onClick={() => setConfirmReset(true)}
            >
              <Trash2 size={14} />
              <span>Reset local stats &amp; streak</span>
            </button>
          ) : (
            <div className="confirm-row">
              <span>Reset all saved stats?</span>
              <div className="confirm-actions">
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="danger-solid-btn"
                  onClick={() => {
                    onResetStats();
                    setConfirmReset(false);
                  }}
                >
                  Yes, reset
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
