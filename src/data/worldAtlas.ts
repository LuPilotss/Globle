import { geoCentroid } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry, Position } from 'geojson';
import { feature as topojsonFeature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldAtlasRaw from 'world-atlas/countries-110m.json';
import type { CountryFeature } from '../types/game';
import { COUNTRY_METADATA_BY_ID } from './countryMetadata';

interface RawCountryProps {
  name?: string;
}

const MAX_BORDER_POINTS = 140;

/** Extracts evenly sampled outer-ring coordinates for fast accurate border-to-border distance. */
function extractBorderPoints(geometry: Geometry): Array<[number, number]> {
  const rings: Position[][] = [];

  if (geometry.type === 'Polygon') {
    if (geometry.coordinates[0]) rings.push(geometry.coordinates[0]);
  } else if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      if (poly[0]) rings.push(poly[0]);
    }
  }

  const allPoints: Array<[number, number]> = [];
  for (const ring of rings) {
    for (const pos of ring) {
      const lon = pos[0];
      const lat = pos[1];
      if (typeof lon === 'number' && typeof lat === 'number') {
        allPoints.push([lon, lat]);
      }
    }
  }

  if (allPoints.length <= MAX_BORDER_POINTS) return allPoints;

  const sampled: Array<[number, number]> = [];
  const step = allPoints.length / MAX_BORDER_POINTS;
  for (let i = 0; i < MAX_BORDER_POINTS; i += 1) {
    const pt = allPoints[Math.floor(i * step)];
    if (pt) sampled.push(pt);
  }
  return sampled;
}

export interface WorldData {
  /** All land geometries rendered on the globe (includes Antarctica & territories for visual realism). */
  allLandFeatures: Array<Feature<Geometry>>;
  /** Playable sovereign countries that can be guessed and chosen as targets. */
  countries: CountryFeature[];
  /** Lookup map from country id to CountryFeature. */
  countriesById: Map<string, CountryFeature>;
}

let cachedWorldData: WorldData | null = null;

/** Builds and caches the GeoJSON world features from the bundled world-atlas TopoJSON. */
export function loadWorldData(): WorldData {
  if (cachedWorldData) return cachedWorldData;

  const topology = worldAtlasRaw as unknown as Topology<{
    countries: GeometryCollection<RawCountryProps>;
  }>;

  const collection = topojsonFeature(
    topology,
    topology.objects.countries,
  ) as unknown as FeatureCollection<Geometry, RawCountryProps>;

  const allLandFeatures: Array<Feature<Geometry>> = [];
  const countries: CountryFeature[] = [];
  const countriesById = new Map<string, CountryFeature>();

  for (const rawFeature of collection.features) {
    allLandFeatures.push(rawFeature);

    const rawId =
      rawFeature.id !== undefined && rawFeature.id !== null
        ? String(rawFeature.id)
        : (rawFeature.properties?.name ?? '');

    const meta = COUNTRY_METADATA_BY_ID.get(rawId);
    if (!meta) continue;

    const rawCentroid = geoCentroid(rawFeature);
    const centroid: [number, number] = [
      Number.isFinite(rawCentroid[0]) ? rawCentroid[0] : 0,
      Number.isFinite(rawCentroid[1]) ? rawCentroid[1] : 0,
    ];

    const countryFeature: CountryFeature = {
      ...meta,
      feature: rawFeature,
      centroid,
      borderPoints: extractBorderPoints(rawFeature.geometry),
    };

    countries.push(countryFeature);
    countriesById.set(countryFeature.id, countryFeature);
  }

  countries.sort((a, b) => a.name.localeCompare(b.name));

  cachedWorldData = {
    allLandFeatures,
    countries,
    countriesById,
  };
  return cachedWorldData;
}
