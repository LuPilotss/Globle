import type { AppSettings, DistanceUnit, ThemeId } from '../types/game';

const SETTINGS_KEY = 'globle:settings:v1';

export interface ThemeDefinition {
  id: ThemeId;
  label: string;
  description: string;
  swatches: [string, string, string];
  globe: {
    oceanInner: string;
    oceanMid: string;
    oceanOuter: string;
    landFill: string;
    landStroke: string;
    landHoverFill: string;
    landHoverStroke: string;
    graticule: string;
    glowInner: string;
    glowMid: string;
    rim: string;
    revealedFill: string;
    revealedStroke: string;
    correctStroke: string;
  };
}

export const THEME_ORDER: ThemeId[] = ['tropical', 'sunset', 'aurora'];

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  tropical: {
    id: 'tropical',
    label: 'Tropical Daylight',
    description: 'Bright sky backdrop, vivid azure ocean, lush mint land.',
    swatches: ['#38bdf8', '#0ea5e9', '#34d399'],
    globe: {
      oceanInner: '#48cae4',
      oceanMid: '#0096c7',
      oceanOuter: '#023e8a',
      landFill: '#b7ebd0',
      landStroke: 'rgba(15, 76, 92, 0.42)',
      landHoverFill: 'rgba(255, 255, 255, 0.55)',
      landHoverStroke: 'rgba(2, 62, 138, 0.85)',
      graticule: 'rgba(255, 255, 255, 0.24)',
      glowInner: 'rgba(56, 189, 248, 0.48)',
      glowMid: 'rgba(16, 185, 129, 0.2)',
      rim: 'rgba(255, 255, 255, 0.72)',
      revealedFill: '#8b5cf6',
      revealedStroke: '#f5f3ff',
      correctStroke: '#064e3b',
    },
  },
  sunset: {
    id: 'sunset',
    label: 'Vibrant Sunset',
    description: 'Warm coral & magenta sky, rich teal seas, golden accents.',
    swatches: ['#fb7185', '#f59e0b', '#06b6d4'],
    globe: {
      oceanInner: '#22d3ee',
      oceanMid: '#0e7490',
      oceanOuter: '#312e81',
      landFill: '#fde68a',
      landStroke: 'rgba(120, 53, 15, 0.45)',
      landHoverFill: 'rgba(255, 255, 255, 0.48)',
      landHoverStroke: 'rgba(254, 243, 199, 0.95)',
      graticule: 'rgba(254, 243, 199, 0.19)',
      glowInner: 'rgba(251, 113, 133, 0.45)',
      glowMid: 'rgba(251, 191, 36, 0.2)',
      rim: 'rgba(253, 186, 116, 0.72)',
      revealedFill: '#38bdf8',
      revealedStroke: '#e0f2fe',
      correctStroke: '#ecfdf5',
    },
  },
  aurora: {
    id: 'aurora',
    label: 'Aurora Pop',
    description: 'Electric indigo cosmos, neon turquoise ocean, glowing borders.',
    swatches: ['#818cf8', '#22d3ee', '#34d399'],
    globe: {
      oceanInner: '#0891b2',
      oceanMid: '#1d4ed8',
      oceanOuter: '#1e1b4b',
      landFill: '#38a3a5',
      landStroke: 'rgba(224, 242, 254, 0.42)',
      landHoverFill: 'rgba(165, 243, 252, 0.42)',
      landHoverStroke: 'rgba(255, 255, 255, 0.9)',
      graticule: 'rgba(165, 243, 252, 0.17)',
      glowInner: 'rgba(52, 211, 153, 0.42)',
      glowMid: 'rgba(129, 140, 248, 0.22)',
      rim: 'rgba(103, 232, 249, 0.65)',
      revealedFill: '#f472b6',
      revealedStroke: '#fdf2f8',
      correctStroke: '#a7f3d0',
    },
  },
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'tropical',
  distanceUnit: 'km',
  soundEnabled: true,
  autoRotate: true,
};

export function isValidTheme(value: unknown): value is ThemeId {
  return value === 'tropical' || value === 'sunset' || value === 'aurora';
}

export function isValidDistanceUnit(value: unknown): value is DistanceUnit {
  return value === 'km' || value === 'mi';
}

export function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: isValidTheme(parsed.theme) ? parsed.theme : DEFAULT_SETTINGS.theme,
      distanceUnit: isValidDistanceUnit(parsed.distanceUnit)
        ? parsed.distanceUnit
        : DEFAULT_SETTINGS.distanceUnit,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      autoRotate:
        typeof parsed.autoRotate === 'boolean'
          ? parsed.autoRotate
          : DEFAULT_SETTINGS.autoRotate,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors.
  }
}
