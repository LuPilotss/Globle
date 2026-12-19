import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_SETTINGS } from '../lib/settings';
import { SettingsModal } from './SettingsModal';

describe('SettingsModal', () => {
  it('allows switching theme, units, and toggles when streak is 0', async () => {
    const user = userEvent.setup();
    const onUpdateSettings = vi.fn();
    const onSelectDifficulty = vi.fn();

    render(
      <SettingsModal
        settings={DEFAULT_SETTINGS}
        difficulty="easy"
        canChangeDifficulty={true}
        currentStreak={0}
        onUpdateSettings={onUpdateSettings}
        onSelectDifficulty={onSelectDifficulty}
        onResetStats={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /vibrant sunset/i }));
    expect(onUpdateSettings).toHaveBeenCalledWith({ theme: 'sunset' });

    await user.click(screen.getByRole('button', { name: 'mi' }));
    expect(onUpdateSettings).toHaveBeenCalledWith({ distanceUnit: 'mi' });

    await user.click(screen.getByRole('switch', { name: /toggle sound effects/i }));
    expect(onUpdateSettings).toHaveBeenCalledWith({ soundEnabled: false });

    await user.click(screen.getByRole('button', { name: /hard/i }));
    expect(onSelectDifficulty).toHaveBeenCalledWith('hard');
  });

  it('locks other difficulty buttons while on an active streak', () => {
    render(
      <SettingsModal
        settings={DEFAULT_SETTINGS}
        difficulty="medium"
        canChangeDifficulty={false}
        currentStreak={3}
        onUpdateSettings={vi.fn()}
        onSelectDifficulty={vi.fn()}
        onResetStats={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText(/locked \(streak: 3\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /easy/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /hard/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /medium/i })).not.toBeDisabled();
  });

  it('requires confirmation before resetting stats', async () => {
    const user = userEvent.setup();
    const onResetStats = vi.fn();

    render(
      <SettingsModal
        settings={DEFAULT_SETTINGS}
        difficulty="easy"
        canChangeDifficulty={true}
        currentStreak={0}
        onUpdateSettings={vi.fn()}
        onSelectDifficulty={vi.fn()}
        onResetStats={onResetStats}
        onClose={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /reset local stats/i }));
    expect(onResetStats).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /yes, reset/i }));
    expect(onResetStats).toHaveBeenCalledTimes(1);
  });
});
