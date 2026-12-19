interface FlagBadgeProps {
  iso2: string;
  countryName?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Renders a crisp SVG country flag via `flag-icons`.
 * Avoids Unicode regional-indicator emoji flags which fail to render on Windows browsers.
 */
export function FlagBadge({
  iso2,
  countryName,
  size = 'md',
  className = '',
}: FlagBadgeProps) {
  const code = iso2.trim().toLowerCase();
  const valid = /^[a-z]{2}$/.test(code);
  const label = countryName ? `Flag of ${countryName}` : `Flag (${code.toUpperCase()})`;

  if (!valid) {
    return (
      <span
        className={`flag-badge flag-badge-${size} flag-badge-fallback ${className}`}
        role="img"
        aria-label={label}
      >
        ?
      </span>
    );
  }

  return (
    <span
      className={`fi fi-${code} flag-badge flag-badge-${size} ${className}`}
      role="img"
      aria-label={label}
      title={label}
    />
  );
}
