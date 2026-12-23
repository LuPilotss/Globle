import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Globe2,
  GraduationCap,
  Map as MapIcon,
} from 'lucide-react';
import { AVAILABLE_COUNTRY_PACKS } from '../data/packs';
import { CONTINENT_FILTERS } from '../lib/modes';
import type { ContinentFilter, GameMode } from '../types/game';
import type { PracticeScope, RegionFeature } from '../types/packs';
import { FlagBadge } from './FlagBadge';

interface ModeBarProps {
  mode: GameMode;
  dailyCompleted: boolean;
  dailyDateKey: string;
  continentFilter: ContinentFilter;
  practiceScope: PracticeScope;
  selectedCountryId: string;
  selectedRegionId: string;
  availableRegions: RegionFeature[];
  onSelectMode: (mode: GameMode) => void;
  onSelectContinent: (continent: ContinentFilter) => void;
  onSelectScope: (scope: PracticeScope) => void;
  onSelectCountry: (countryId: string) => void;
  onSelectRegion: (regionId: string) => void;
}

export function ModeBar({
  mode,
  dailyCompleted,
  dailyDateKey,
  continentFilter,
  practiceScope,
  selectedCountryId,
  selectedRegionId,
  availableRegions,
  onSelectMode,
  onSelectContinent,
  onSelectScope,
  onSelectCountry,
  onSelectRegion,
}: ModeBarProps) {
  return (
    <div className="mode-bar-wrap">
      <div className="mode-bar" role="tablist" aria-label="Game mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'unlimited'}
          className={`mode-tab${mode === 'unlimited' ? ' active' : ''}`}
          onClick={() => onSelectMode('unlimited')}
        >
          <Globe2 size={14} aria-hidden="true" />
          <span>Unlimited</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'daily'}
          className={`mode-tab${mode === 'daily' ? ' active' : ''}`}
          onClick={() => onSelectMode('daily')}
        >
          <CalendarDays size={14} aria-hidden="true" />
          <span>Daily</span>
          {dailyCompleted && (
            <CheckCircle2
              size={13}
              className="daily-done-icon"
              aria-label="Daily completed"
            />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'practice'}
          className={`mode-tab${mode === 'practice' ? ' active' : ''}`}
          onClick={() => onSelectMode('practice')}
        >
          <GraduationCap size={14} aria-hidden="true" />
          <span>Practice</span>
        </button>
      </div>

      {mode === 'daily' && (
        <span className="mode-badge-meta">Daily Challenge · {dailyDateKey}</span>
      )}

      {mode === 'practice' && (
        <div className="practice-drilldown">
          <div
            className="scope-pills"
            role="group"
            aria-label="Practice scope"
          >
            <button
              type="button"
              className={`scope-chip${practiceScope === 'countries' ? ' active' : ''}`}
              aria-pressed={practiceScope === 'countries'}
              onClick={() => onSelectScope('countries')}
            >
              <Globe2 size={13} aria-hidden="true" />
              <span>Countries</span>
            </button>
            <button
              type="button"
              className={`scope-chip${practiceScope === 'regions' ? ' active' : ''}`}
              aria-pressed={practiceScope === 'regions'}
              onClick={() => onSelectScope('regions')}
            >
              <MapIcon size={13} aria-hidden="true" />
              <span>Regions</span>
            </button>
            <button
              type="button"
              className={`scope-chip${practiceScope === 'cities' ? ' active' : ''}`}
              aria-pressed={practiceScope === 'cities'}
              onClick={() => onSelectScope('cities')}
            >
              <Building2 size={13} aria-hidden="true" />
              <span>Cities</span>
            </button>
          </div>

          <ChevronRight
            size={14}
            className="breadcrumb-sep"
            aria-hidden="true"
          />

          {practiceScope === 'countries' && (
            <div
              className="continent-strip"
              role="group"
              aria-label="Practice continent filter"
            >
              {CONTINENT_FILTERS.map((continent) => (
                <button
                  key={continent}
                  type="button"
                  className={`continent-chip${continentFilter === continent ? ' active' : ''}`}
                  aria-pressed={continentFilter === continent}
                  onClick={() => onSelectContinent(continent)}
                >
                  {continent}
                </button>
              ))}
            </div>
          )}

          {(practiceScope === 'regions' || practiceScope === 'cities') && (
            <div className="pack-selectors">
              {AVAILABLE_COUNTRY_PACKS.map((pack) => (
                <button
                  key={pack.countryId}
                  type="button"
                  className={`continent-chip pack-country-chip${selectedCountryId === pack.countryId ? ' active' : ''}`}
                  aria-pressed={selectedCountryId === pack.countryId}
                  onClick={() => onSelectCountry(pack.countryId)}
                >
                  <FlagBadge iso2={pack.iso2} countryName={pack.name} size="sm" />
                  <span>{pack.nativeName}</span>
                </button>
              ))}

              {practiceScope === 'cities' && availableRegions.length > 0 && (
                <>
                  <ChevronRight
                    size={14}
                    className="breadcrumb-sep"
                    aria-hidden="true"
                  />
                  <select
                    className="region-select"
                    aria-label="Select region for cities practice"
                    value={selectedRegionId}
                    onChange={(e) => onSelectRegion(e.target.value)}
                  >
                    {availableRegions.map((region) => (
                      <option key={region.id} value={region.id}>
                        {region.name}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
