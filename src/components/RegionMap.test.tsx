import { render, screen } from '@testing-library/react';
import { loadItalyPack } from '../data/packs/italy';
import { THEMES } from '../lib/settings';
import { RegionMap } from './RegionMap';

describe('RegionMap', () => {
  const italy = loadItalyPack();

  it('renders the Italian regions Mercator map canvas and zoom controls', () => {
    render(
      <RegionMap
        mode="regions"
        regions={italy.regions}
        guesses={[]}
        focusCoords={null}
        revealedTargetId={null}
        allowClickGuess={true}
        theme={THEMES.tropical}
        distanceUnit="km"
      />,
    );

    expect(
      screen.getByLabelText(/interactive map of italian regions/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/zoom in/i)).toBeInTheDocument();
  });

  it('renders the zoomed Abruzzo cities map canvas', () => {
    const abruzzo = italy.regionsById.get('IT-13')!;
    const cities = italy.citiesByRegion.get('IT-13')!;
    render(
      <RegionMap
        mode="cities"
        regions={italy.regions}
        activeRegion={abruzzo}
        cities={cities}
        guesses={[]}
        focusCoords={null}
        revealedTargetId={null}
        allowClickGuess={true}
        theme={THEMES.tropical}
        distanceUnit="km"
      />,
    );

    expect(
      screen.getByLabelText(/interactive map of abruzzo cities/i),
    ).toBeInTheDocument();
  });
});
