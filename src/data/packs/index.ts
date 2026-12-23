import type { CountryPack } from '../../types/packs';
import { loadItalyPack } from './italy';

export interface CountryPackSummary {
  countryId: string;
  iso2: string;
  nativeName: string;
  name: string;
  regionCount: number;
}

export const AVAILABLE_COUNTRY_PACKS: CountryPackSummary[] = [
  {
    countryId: '380',
    iso2: 'it',
    nativeName: 'Italia',
    name: 'Italy',
    regionCount: 20,
  },
];

/** Returns the loaded CountryPack for the given world-atlas countryId, or null if unavailable. */
export function getCountryPack(countryId: string): CountryPack | null {
  switch (countryId) {
    case '380':
      return loadItalyPack();
    default:
      return null;
  }
}
