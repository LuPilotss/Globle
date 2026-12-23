# Globle

A vibrant, interactive multi-level world geography guessing game built with React, TypeScript, Vite, and `d3-geo`.

**[Play Live on GitHub Pages →](https://lupilotss.github.io/Globle/)**

## Features

- **Multi-Level Practice Drill-Down**:
  - **Countries** → filter by continent (`All`, `Africa`, `Asia`, `Europe`, `North America`, `Oceania`, `South America`).
  - **Regions** → pick **Italia** and guess all 20 *regioni* on a zoomed-in Mercator map with native Italian names (`Toscana`, `Sicilia`, `Lombardia`, …) and English aliases accepted in search (`"Tuscany"`, `"Sicily"`, …).
  - **Cities** → pick **Italia** → pick any region to guess from **100% of all 7,904 official Italian *comuni*** (including all **305** in Abruzzo, **1,506** in Lombardia, **273** in Toscana, etc.) — **lazy-loaded** in a tiny separate chunk only when playing Cities, with crisp pin markers and directional arrow pointers.
  - Built on a scalable `CountryPack` architecture so additional countries can plug in cleanly.
- **3 Game Modes**:
  - **Unlimited**: Fresh random country every round with streak & score tracking.
  - **Daily Challenge**: Date-seeded mystery country (same country worldwide each day), saved progress in `localStorage`, countdown to tomorrow's challenge, and date-stamped sharing.
  - **Practice Mode**: Countries, Regions & Cities training without affecting your main streak.
- **3 Difficulty Modes & Streak Lock**:
  - **Easy**: Click map/globe freely or type names, **12 tries max**, light score (`100` base).
  - **Medium**: Type names only (no clicking), **8 tries max**, solid score (`450` base).
  - **Hard**: Type names only, **6 tries max**, heavy hint penalties (`-120 pts` each), huge score (`1,000` base).
  - Header **New** asks for confirmation, ends your streak, resets all saved stats, and starts fresh.
- **Smooth 60fps Globe, Mercator RegionMap & Directional Gradient Shading**:
  - Always-on great-circle **directional shadow gradient** (lighter away from the target, stronger toward it) on both the 3D globe and the 2D Italian regions map.
  - Scale-appropriate high-contrast proximity tiers for **Countries**, **Regions** (`0–850+ km`), and **Cities** (`<12–190+ km`).
- **SVG Flags, Themes & Polish**: Crisp offline SVG flags via `flag-icons`, 3 vibrant themes (**Tropical Daylight**, **Vibrant Sunset**, **Aurora Pop**), `km`/`mi` toggle, Web Audio sounds, win confetti, spoiler-free Share button, and enhanced Stats modal.

## Engineering & CI/CD

- **Issues → Feature Branches → Pull Requests → CI Checks → Merge → GitHub Pages Deploy**
- **CI** (`.github/workflows/ci.yml`): Runs ESLint, TypeScript typechecking, Vitest tests with coverage, and production build.
- **CD** (`.github/workflows/deploy.yml`): Automatically deploys `main` to GitHub Pages.

## Local Development

```bash
npm install
npm run dev
```

## Tech Stack

- React 19 + TypeScript 5 + Vite 6
- `d3-geo` + `topojson-client` + `world-atlas` (`110m`) + simplified openpolis Italy GeoJSON (`49 KB`)
- `flag-icons` + `lucide-react`
- Vitest + Testing Library + ESLint
