import { render, screen } from '@testing-library/react';
import { FlagBadge } from './FlagBadge';

describe('FlagBadge', () => {
  it('renders a flag-icons SVG span for Jordan (jo)', () => {
    render(<FlagBadge iso2="jo" countryName="Jordan" size="lg" />);
    const flag = screen.getByRole('img', { name: /flag of jordan/i });
    expect(flag).toHaveClass('fi', 'fi-jo', 'flag-badge-lg');
  });

  it('normalizes uppercase ISO2 codes', () => {
    render(<FlagBadge iso2="IT" countryName="Italy" />);
    const flag = screen.getByRole('img', { name: /flag of italy/i });
    expect(flag).toHaveClass('fi-it');
  });

  it('renders a fallback badge for invalid ISO2 codes', () => {
    render(<FlagBadge iso2="" countryName="Unknown" />);
    const flag = screen.getByRole('img', { name: /flag of unknown/i });
    expect(flag).toHaveClass('flag-badge-fallback');
  });
});
