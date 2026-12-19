# Globle

An interactive, lightweight 3D world country guessing game built with React, TypeScript, Vite, and `d3-geo`.

**[Play Live on GitHub Pages →](https://lupilotss.github.io/Globle/)**

## Features

- **Interactive 3D Globe**: Smooth Canvas orthographic projection powered by `d3-geo` and `world-atlas` TopoJSON — drag to rotate, scroll or use controls to zoom, hover for tooltips, and click countries directly to guess.
- **Proximity Heatmap**: Far guesses appear in light pale tones and warm up through apricot and orange into deep crimson as you get closer. Exact matches glow emerald.
- **Border-to-Border Distance & Compass Direction**: Every guess calculates the shortest great-circle distance (in km) between country borders and displays an 8-point compass direction (`N`, `NE`, `E`, `SE`, `S`, `SW`, `W`, `NW`).
- **Unlimited Tries & Endless Rounds**: Every page load and every **Play again** picks a fresh mystery country (never repeating the last round).
- **Progressive Hints**: Unlock clues step by step — Continent, Region, Name Clue (starting letter + letter count), Capital, and Flag.
- **Local Stats (No Database Required)**: Tracks games played, win rate, current/best streak, fewest guesses, and average guesses in `localStorage`.
- **Smart Autocomplete**: Accent-insensitive, alias-aware search (`usa`, `uk`, `holland`, `ivory coast`, etc.) with keyboard navigation.

## Engineering & CI/CD

- **CI Pipeline** (`.github/workflows/ci.yml`): Runs ESLint, TypeScript typechecking, Vitest unit/component tests with coverage, and production build on every push and pull request to `main`.
- **CD Pipeline** (`.github/workflows/deploy.yml`): Automatically builds and deploys `main` to GitHub Pages.
- **Workflow**: Feature branches → Pull Requests → CI checks → merge to `main`.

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
- `lucide-react` icons
- Vitest + Testing Library + ESLint
