import type { Feature, Geometry } from 'geojson';
import type { CompassDirection } from './game';

export type PracticeScope = 'countries' | 'regions' | 'cities';

export type CityKind = 'capoluogo' | 'città' | 'borgo';

export interface RegionMetadata {
  /** Unique pack-scoped id matching GeoJSON feature id (e.g. 'IT-13'). */
  id: string;
  /** Native display name (e.g. 'Toscana'). */
  name: string;
  /** Accepted search aliases including English names (e.g. ['tuscany']). */
  aliases: string[];
  /** Regional capital city (e.g. 'Firenze'). */
  capital: string;
  /** Macro area hint (e.g. 'Centro', 'Nord-Ovest', 'Sud', 'Isole'). */
  zone: string;
  /** Short population hint (e.g. '~1.3M'). */
  population: string;
}

export interface RegionFeature extends RegionMetadata {
  countryId: string;
  feature: Feature<Geometry>;
  centroid: [number, number];
  borderPoints: Array<[number, number]>;
}

export interface CityMetadata {
  id: string;
  name: string;
  aliases: string[];
  regionId: string;
  /** Province code (e.g. 'AQ', 'PE', 'CH', 'TE'). */
  province: string;
  /** Full province name used in hints. */
  provinceName: string;
  kind: CityKind;
  /** Geographic coordinate [longitude, latitude] in degrees. */
  coords: [number, number];
  /** Short geographic or cultural clue for hints (never reveals the name). */
  clue: string;
}

export interface CountryPack {
  /** Matches world-atlas ISO numeric id (e.g. '380' for Italy). */
  countryId: string;
  iso2: string;
  /** Native name (e.g. 'Italia'). */
  nativeName: string;
  /** English name (e.g. 'Italy'). */
  name: string;
  regions: RegionFeature[];
  regionsById: Map<string, RegionFeature>;
  citiesByRegion: Map<string, CityMetadata[]>;
}

export interface SubGuessRecord {
  id: string;
  name: string;
  subtitle: string;
  /** GeoJSON feature when guessing regions, null when guessing cities. */
  feature?: Feature<Geometry>;
  /** Centroid or city coordinate [lon, lat]. */
  coords: [number, number];
  distanceKm: number;
  isCorrect: boolean;
  isBordering: boolean;
  bearingDeg: number;
  direction: CompassDirection;
  color: string;
  attempt: number;
}
