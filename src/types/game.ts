import type { Feature, Geometry } from 'geojson';

export type Continent =
  | 'Africa'
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'Oceania'
  | 'South America';

export type CompassDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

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
  /** ISO 3166-1 alpha-2 code (lowercase) for emoji flag generation. */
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
  /** Distribution of guess counts for won games (key = guess count string). */
  history: number[];
}

export interface GameSnapshot {
  target: CountryFeature;
  guesses: GuessRecord[];
  hintsRevealed: number;
  status: 'playing' | 'won';
  /** ISO country id of the last guessed country (used to animate globe fly-to). */
  lastGuessedId: string | null;
  /** Whether the player gave up on this round. */
  gaveUp: boolean;
}
