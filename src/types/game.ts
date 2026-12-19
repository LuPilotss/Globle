import type { Feature, Geometry } from 'geojson';

export type Continent =
  | 'Africa'
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'Oceania'
  | 'South America';

export type CompassDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export type DifficultyId = 'easy' | 'medium' | 'hard';

export type GameMode = 'unlimited' | 'daily' | 'practice';

export type ContinentFilter = 'All' | Continent;

export type ThemeId = 'tropical' | 'sunset' | 'aurora';

export type DistanceUnit = 'km' | 'mi';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  tagline: string;
  /** Whether clicking directly on the 3D globe submits a guess. */
  allowGlobeClick: boolean;
  /** Maximum guesses allowed, or null for unlimited. */
  maxGuesses: number | null;
  /** Starting score for winning on the 1st guess with 0 hints. */
  baseScore: number;
  /** Points subtracted for each guess after the first. */
  guessPenalty: number;
  /** Points subtracted for each hint revealed. */
  hintPenalty: number;
  /** Minimum possible score awarded for a win. */
  minScore: number;
  /** Accent color used for badges & buttons. */
  accent: string;
}

export interface ScoreBreakdown {
  baseScore: number;
  guessPenaltyTotal: number;
  hintPenaltyTotal: number;
  finalScore: number;
}

export interface AppSettings {
  theme: ThemeId;
  distanceUnit: DistanceUnit;
  soundEnabled: boolean;
  autoRotate: boolean;
  directionalShading: boolean;
}

export interface CountryMetadata {
  /** Key matching world-atlas geometry id (or normalized name when id is missing). */
  id: string;
  /** Clean display name shown in UI. */
  name: string;
  /** Alternative names / abbreviations accepted in search. */
  aliases: string[];
  /** Geographic continent. */
  continent: Continent;
  /** More specific geographic subregion (used for progressive hints). */
  subregion: string;
  /** Capital city (used for progressive hints). */
  capital: string;
  /** ISO 3166-1 alpha-2 code (lowercase) for SVG flag rendering. */
  iso2: string;
}

export interface CountryFeature extends CountryMetadata {
  /** GeoJSON polygon/multipolygon geometry from world-atlas. */
  feature: Feature<Geometry>;
  /** Spherical centroid [longitude, latitude] in degrees. */
  centroid: [number, number];
  /** Flattened outer-ring vertices [longitude, latitude] for border-to-border distance calculation. */
  borderPoints: Array<[number, number]>;
}

export interface GuessRecord {
  country: CountryFeature;
  /** Great-circle border-to-border distance in km (0 if exact match or bordering). */
  distanceKm: number;
  /** Whether this guess is the exact target country. */
  isCorrect: boolean;
  /** Whether the guessed country shares a border with the target country (distance === 0 && !isCorrect). */
  isBordering: boolean;
  /** Compass bearing in degrees [0, 360) from guess centroid to target centroid. */
  bearingDeg: number;
  /** 8-way compass direction from guess toward target. */
  direction: CompassDirection;
  /** Heat intensity in [0, 1] (1 = exact/adjacent hot, 0 = antipodal cold). */
  heat: number;
  /** Hex color representing proximity on the globe. */
  color: string;
  /** 1-based attempt number. */
  attempt: number;
}

export interface HintItem {
  id: 'continent' | 'subregion' | 'capital' | 'first-letter' | 'flag';
  label: string;
  value: string;
}

export interface GameStats {
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  bestStreak: number;
  /** Fewest guesses taken to win a round, null if no wins yet. */
  bestGuesses: number | null;
  /** Total guesses across all completed wins. */
  totalWinGuesses: number;
  /** Cumulative score across all won rounds. */
  totalScore: number;
  /** Highest single-round score achieved. */
  bestScore: number;
  /** Win counts broken down by difficulty mode. */
  winsByDifficulty: Record<DifficultyId, number>;
  /** Distribution of recent guess counts for won games. */
  history: number[];
}

export interface GameSnapshot {
  difficulty: DifficultyId;
  target: CountryFeature;
  guesses: GuessRecord[];
  hintsRevealed: number;
  status: 'playing' | 'won' | 'lost';
  /** ISO country id of the last guessed country (used to animate globe fly-to). */
  lastGuessedId: string | null;
  /** Whether the player gave up on this round. */
  gaveUp: boolean;
  /** Final score awarded for this round (0 if lost/gave up, null while playing). */
  roundScore: number | null;
}
