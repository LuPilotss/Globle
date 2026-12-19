import { iso2ToFlagEmoji } from '../data/countryMetadata';
import { loadWorldData } from '../data/worldAtlas';
import {
  bearingToDirection,
  calculateBearingDeg,
  calculateCountryDistanceKm,
  directionArrow,
  directionLabel,
  distanceToColor,
  distanceToHeat,
  formatDistance,
  haversineDistanceKm,
  proximityLabel,
} from './geo';

describe('worldAtlas & countryMetadata', () => {
  it('loads over 160 playable countries with valid centroids and metadata', () => {
    const world = loadWorldData();
    expect(world.countries.length).toBeGreaterThanOrEqual(165);
    expect(world.allLandFeatures.length).toBeGreaterThan(world.countries.length);

    for (const country of world.countries) {
      expect(country.name.length).toBeGreaterThan(0);
      expect(country.capital.length).toBeGreaterThan(0);
      expect(country.iso2).toHaveLength(2);
      expect(country.borderPoints.length).toBeGreaterThan(0);
      expect(Number.isFinite(country.centroid[0])).toBe(true);
      expect(Number.isFinite(country.centroid[1])).toBe(true);
    }
  });

  it('converts ISO2 codes to flag emojis', () => {
    expect(iso2ToFlagEmoji('it')).toBe('🇮🇹');
    expect(iso2ToFlagEmoji('JP')).toBe('🇯🇵');
    expect(iso2ToFlagEmoji('')).toBe('🏳️');
  });
});

describe('geo calculations', () => {
  it('computes accurate Haversine distance between Paris and Tokyo', () => {
    const dist = haversineDistanceKm([2.3522, 48.8566], [139.6917, 35.6895]);
    expect(dist).toBeGreaterThan(9600);
    expect(dist).toBeLessThan(9850);
  });

  it('returns 0 distance for identical points', () => {
    expect(haversineDistanceKm([12.5, 41.9], [12.5, 41.9])).toBe(0);
  });

  it('returns 0 distance between Italy and France (bordering countries)', () => {
    const { countriesById } = loadWorldData();
    const italy = countriesById.get('380')!;
    const france = countriesById.get('250')!;
    expect(calculateCountryDistanceKm(italy, france)).toBe(0);
  });

  it('computes realistic distance between Italy and Japan', () => {
    const { countriesById } = loadWorldData();
    const italy = countriesById.get('380')!;
    const japan = countriesById.get('392')!;
    const dist = calculateCountryDistanceKm(italy, japan);
    expect(dist).toBeGreaterThan(8000);
    expect(dist).toBeLessThan(10500);
  });

  it('computes cardinal compass bearings and directions accurately', () => {
    expect(bearingToDirection(calculateBearingDeg([0, 0], [0, 10]))).toBe('N');
    expect(bearingToDirection(calculateBearingDeg([0, 0], [10, 0]))).toBe('E');
    expect(bearingToDirection(calculateBearingDeg([0, 10], [0, 0]))).toBe('S');
    expect(bearingToDirection(calculateBearingDeg([10, 0], [0, 0]))).toBe('W');
    expect(bearingToDirection(45)).toBe('NE');
    expect(bearingToDirection(359)).toBe('N');
    expect(directionArrow('NE')).toBe('↗');
    expect(directionLabel('SW')).toBe('South-West');
  });

  it('maps close distances to stronger heat and darker crimson color', () => {
    const nearHeat = distanceToHeat(300);
    const farHeat = distanceToHeat(12000);
    expect(nearHeat).toBeGreaterThan(farHeat);
    expect(distanceToHeat(0)).toBe(1);
    expect(distanceToHeat(20000)).toBe(0);

    expect(distanceToColor(0, true)).toBe('#10b981');
    const closeColor = distanceToColor(100);
    const farColor = distanceToColor(14500);
    expect(closeColor).toMatch(/^#[0-9a-f]{6}$/);
    expect(farColor).toMatch(/^#[0-9a-f]{6}$/);
    // Close color has much lower blue/green channel (deeper red) than pale far color
    const closeGreen = parseInt(closeColor.slice(3, 5), 16);
    const farGreen = parseInt(farColor.slice(3, 5), 16);
    expect(closeGreen).toBeLessThan(farGreen);
  });

  it('formats distance and proximity labels', () => {
    expect(formatDistance(1234.6)).toBe('1,235 km');
    expect(proximityLabel(0, true, false)).toBe('Found it!');
    expect(proximityLabel(0, false, true)).toBe('Bordering!');
    expect(proximityLabel(400, false, false)).toBe('Scorching');
    expect(proximityLabel(1200, false, false)).toBe('Very close');
    expect(proximityLabel(2500, false, false)).toBe('Warm');
    expect(proximityLabel(5000, false, false)).toBe('Cool');
    expect(proximityLabel(8000, false, false)).toBe('Cold');
    expect(proximityLabel(12000, false, false)).toBe('Freezing');
  });
});
