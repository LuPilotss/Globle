# Globle

A vibrant, interactive 3D world country guessing game built with React, TypeScript, Vite, and `d3-geo`.

**[Play Live on GitHub Pages →](https://lupilotss.github.io/Globle/)**

## Features

- **3 Difficulty Modes & Streak Lock**:
  - **Easy**: Click countries directly on the globe or type names, unlimited guesses, low score (`100` base).
  - **Medium**: Type country names only (no globe clicking), **8 tries max**, solid score (`450` base).
  - **Hard**: Type country names only, **6 tries max**, heavy hint penalties (`-120 pts` each), huge score (`1,000` base).
  - Difficulty can be chosen when starting or after losing a streak — locked while your winning streak is active.
- **Vibrant Themes & Settings**: Switch live between **Tropical Daylight** (default), **Vibrant Sunset**, and **Aurora Pop**. Toggle `km` / `mi` distance units, synthesized Web Audio sound effects, and idle globe auto-rotation — all persisted in `localStorage`.
- **Interactive 3D Globe**: Theme-aware orthographic Canvas globe powered by `d3-geo` and `world-atlas` TopoJSON — drag to rotate, zoom, hover for tooltips, smooth fly-to on each guess, and gentle auto-spin before your first guess.
- **Reliable SVG Flag Hints**: Progressive hints unlock Continent, Region, Name Clue, Capital, and crisp offline SVG flags via `flag-icons` (works on Windows, macOS, Linux, and mobile).
- **Proximity Heatmap & Compass Direction**: Border-to-border great-circle distance and 8-point compass direction (`N`–`NW`).
- **Confetti, Sound & Sharing**: Celebration confetti burst on win, optional pitch-scaled Web Audio feedback, spoiler-free share summary with emoji proximity row, and enhanced Stats modal (total score, best round, per-difficulty wins, and recent guess bar chart).

## Engineering & CI/CD

- **Issues → Feature Branches → Pull Requests → CI Checks → Merge → GitHub Pages Deploy**
- **CI** (`.github/workflows/ci.yml`): Runs ESLint, TypeScript typechecking, Vitest tests with coverage, and production build.
- **CD** (`.github/workflows/deploy.yml`): Automatically deploys `main` to GitHub Pages.

## Local Development

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Typecheck and build production bundle |
| `npm run lint` | Run ESLint checks |
| `npm run typecheck` | Run TypeScript compiler checks |
| `npm test` | Run Vitest unit & component tests |
| `npm run test:coverage` | Run tests with V8 coverage report |

## Tech Stack

- React 19 + TypeScript 5 + Vite 6
- `d3-geo` + `topojson-client` + `world-atlas`
- `flag-icons` + `lucide-react`
- Vitest + Testing Library + ESLint
