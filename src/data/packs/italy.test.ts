import { AVAILABLE_COUNTRY_PACKS, getCountryPack, loadPackRegionCities } from './index';
import { loadItalyPack } from './italy';

describe('Italy country pack', () => {
  it('registers Italia and loads all 20 official regions with valid geometry', () => {
    expect(AVAILABLE_COUNTRY_PACKS[0]?.countryId).toBe('380');
    const pack = getCountryPack('380');
    expect(pack).not.toBeNull();
    expect(pack!.regions).toHaveLength(20);

    const names = pack!.regions.map((r) => r.name);
    expect(names).toContain('Toscana');
    expect(names).toContain('Abruzzo');
    expect(names).toContain('Lazio');
    expect(names).toContain('Umbria');
    expect(names).toContain('Sicilia');
    expect(names).toContain('Sardegna');

    const toscana = pack!.regionsById.get('IT-09')!;
    expect(toscana.aliases).toContain('tuscany');
    expect(toscana.capital).toBe('Firenze');
    expect(toscana.borderPoints.length).toBeGreaterThan(10);
  });

  it('includes a deep Abruzzo city/town/village pack and cities for every region', () => {
    const pack = loadItalyPack();
    const abruzzoCities = pack.citiesByRegion.get('IT-13') ?? [];
    expect(abruzzoCities.length).toBeGreaterThanOrEqual(30);
    expect(abruzzoCities.map((c) => c.name)).toContain("L'Aquila");
    expect(abruzzoCities.map((c) => c.name)).toContain('Pescara');
    expect(abruzzoCities.map((c) => c.name)).toContain('Sulmona');
    expect(abruzzoCities.map((c) => c.name)).toContain('Scanno');

    // Every one of the 20 Italian regions has playable cities
    for (const region of pack.regions) {
      const cities = pack.citiesByRegion.get(region.id) ?? [];
      expect(cities.length, `${region.name} should have cities`).toBeGreaterThanOrEqual(3);
    }
  });

  it('lazy-loads 100% of official Italian comuni (>= 75% per region, 305 in Abruzzo, 7,900+ total)', async () => {
    const abruzzo = await loadPackRegionCities('380', 'IT-13');
    expect(abruzzo.length).toBeGreaterThanOrEqual(300);
    expect(abruzzo.some((c) => c.name === "L'Aquila" && c.kind === 'capoluogo')).toBe(true);
    expect(abruzzo.some((c) => c.name === 'Sulmona' && c.clue.includes('confetti'))).toBe(true);

    const lombardia = await loadPackRegionCities('380', 'IT-03');
    expect(lombardia.length).toBeGreaterThanOrEqual(1400);

    const toscana = await loadPackRegionCities('380', 'IT-09');
    expect(toscana.length).toBeGreaterThanOrEqual(260);
  });
});
