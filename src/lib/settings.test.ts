import { formatDistance } from './geo';
import {
  DEFAULT_SETTINGS,
  isValidDistanceUnit,
  isValidTheme,
  loadSettings,
  saveSettings,
  THEMES,
} from './settings';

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
    });
    expect(loadSettings()).toEqual({
      theme: 'sunset',
      distanceUnit: 'mi',
      soundEnabled: false,
      autoRotate: false,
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
});
