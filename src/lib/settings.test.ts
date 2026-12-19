import { EXACT_MATCH_COLOR, formatDistance, PROXIMITY_TIERS } from './geo';
import {
  DEFAULT_SETTINGS,
  isValidDistanceUnit,
  isValidTheme,
  loadSettings,
  saveSettings,
  THEME_ORDER,
  THEMES,
} from './settings';

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function rgbDistance(a: string, b: string): number {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

describe('settings storage and themes', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('defaults to Tropical Daylight, km, sound on, auto-rotate on', () => {
    const s = loadSettings();
    expect(s).toEqual(DEFAULT_SETTINGS);
    expect(s.theme).toBe('tropical');
    expect(s.distanceUnit).toBe('km');
  });

  it('persists and reloads user settings', () => {
    saveSettings({
      theme: 'sunset',
      distanceUnit: 'mi',
      soundEnabled: false,
      autoRotate: false,
      directionalShading: false,
    });
    expect(loadSettings()).toEqual({
      theme: 'sunset',
      distanceUnit: 'mi',
      soundEnabled: false,
      autoRotate: false,
      directionalShading: false,
    });
  });

  it('validates themes and distance units and exposes complete globe palettes', () => {
    expect(isValidTheme('tropical')).toBe(true);
    expect(isValidTheme('sunset')).toBe(true);
    expect(isValidTheme('aurora')).toBe(true);
    expect(isValidTheme('invalid')).toBe(false);

    expect(isValidDistanceUnit('km')).toBe(true);
    expect(isValidDistanceUnit('mi')).toBe(true);
    expect(isValidDistanceUnit('nm')).toBe(false);

    expect(THEMES.tropical.globe.oceanInner).toMatch(/^#/);
    expect(THEMES.sunset.globe.landFill).toMatch(/^#/);
    expect(THEMES.aurora.globe.rim).toContain('rgba');
  });

  it('formats distances in km and miles accurately', () => {
    expect(formatDistance(1000, 'km')).toBe('1,000 km');
    expect(formatDistance(1000, 'mi')).toBe('621 mi');
  });

  it('maintains strong RGB color contrast between every theme landFill and every guess tier', () => {
    const allGuessColors = [
      ...PROXIMITY_TIERS.map((t) => t.color),
      EXACT_MATCH_COLOR,
    ];

    for (const themeId of THEME_ORDER) {
      const land = THEMES[themeId].globe.landFill;
      for (const guessColor of allGuessColors) {
        expect(
          rgbDistance(land, guessColor),
          `${themeId} land (${land}) too close to guess color (${guessColor})`,
        ).toBeGreaterThanOrEqual(90);
      }
    }
  });
});
