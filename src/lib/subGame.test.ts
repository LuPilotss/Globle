import { loadItalyPack } from '../data/packs/italy';
import {
  buildCityHints,
  buildRegionHints,
  CITY_PROXIMITY_TIERS,
  evaluateCityGuess,
  evaluateRegionGuess,
  REGION_PROXIMITY_TIERS,
  searchNamedEntities,
} from './subGame';

describe('sub-national region & city game engine', () => {
  const italy = loadItalyPack();

  it('detects bordering Italian regions (Toscana and Umbria = 0 km) and distant ones (Sicilia)', () => {
    const toscana = italy.regionsById.get('IT-09')!;
    const umbria = italy.regionsById.get('IT-10')!;
    const sicilia = italy.regionsById.get('IT-19')!;

    const border = evaluateRegionGuess(umbria, toscana, 1);
    expect(border.isCorrect).toBe(false);
    expect(border.isBordering).toBe(true);
    expect(border.distanceKm).toBe(0);
    expect(border.color).toBe(REGION_PROXIMITY_TIERS[0]!.color);

    const far = evaluateRegionGuess(sicilia, toscana, 2);
    expect(far.distanceKm).toBeGreaterThan(400);
    expect(['N', 'NW']).toContain(far.direction);
  });

  it('evaluates Abruzzo city distances accurately (Pescara vs Chieti vs L Aquila)', () => {
    const abruzzo = italy.citiesByRegion.get('IT-13')!;
    const pescara = abruzzo.find((c) => c.name === 'Pescara')!;
    const chieti = abruzzo.find((c) => c.name === 'Chieti')!;
    const laquila = abruzzo.find((c) => c.name === "L'Aquila")!;

    const close = evaluateCityGuess(chieti, pescara, 1);
    expect(close.distanceKm).toBeGreaterThan(8);
    expect(close.distanceKm).toBeLessThan(20);
    expect(close.direction).toBe('N');

    const farther = evaluateCityGuess(laquila, pescara, 2);
    expect(farther.distanceKm).toBeGreaterThan(55);
    expect(farther.distanceKm).toBeLessThan(85);

    expect(CITY_PROXIMITY_TIERS).toHaveLength(8);
  });

  it('matches English aliases in search while keeping native Italian display names', () => {
    const found = searchNamedEntities(italy.regions, 'tuscany', new Set());
    expect(found[0]?.name).toBe('Toscana');

    const excluded = searchNamedEntities(
      italy.regions,
      'tuscany',
      new Set(['IT-09']),
    );
    expect(excluded).toHaveLength(0);
  });

  it('builds 4 progressive hints for regions and cities', () => {
    const abruzzo = italy.regionsById.get('IT-13')!;
    const rHints = buildRegionHints(abruzzo);
    expect(rHints).toHaveLength(4);
    expect(rHints[3]?.value).toBe("L'Aquila");

    const sulmona = italy.citiesByRegion
      .get('IT-13')!
      .find((c) => c.name === 'Sulmona')!;
    const cHints = buildCityHints(sulmona);
    expect(cHints).toHaveLength(4);
    expect(cHints[1]?.value).toContain('AQ');
  });
});
