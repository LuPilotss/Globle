# Globle

A vibrant, interactive 3D world country guessing game built with React, TypeScript, Vite, and `d3-geo`.

**[Play Live on GitHub Pages →](https://lupilotss.github.io/Globle/)**

## Features

- **3 Game Modes**:
  - **Unlimited**: Fresh random country every round with streak & score tracking.
  - **Daily Challenge**: Date-seeded mystery country (same country worldwide each day), saved progress in `localStorage`, countdown to tomorrow's challenge, and date-stamped sharing.
  - **Practice Mode**: Filter countries by continent (`All`, `Africa`, `Asia`, `Europe`, `North America`, `Oceania`, `South America`) without affecting your main streak.
- **3 Difficulty Modes & Streak Lock**:
  - **Easy**: Click countries directly on the globe or type names, **12 tries max**, light score (`100` base).
  - **Medium**: Type country names only (no globe clicking), **8 tries max**, solid score (`450` base).
  - **Hard**: Type country names only, **6 tries max**, heavy hint penalties (`-120 pts` each), huge score (`1,000` base).
  - Difficulty locks during an active winning streak and unlocks when your streak resets. Header **New** asks for confirmation, ends your streak, resets all saved stats, and starts fresh.
- **Smooth 60fps Globe & Directional Gradient Shading**: Lightweight `world-atlas/countries-110m.json` coastlines with spherical bounding-circle hit-testing and `requestAnimationFrame` hover throttling. Wrong guesses receive a live great-circle **directional shadow gradient** (lighter away from the target, stronger toward it) plus 8 high-contrast proximity color tiers across every theme.
- **SVG Flags Everywhere**: Offline crisp SVG flags via `flag-icons` inside the **Search dropdown**, **Guesses column**, **latest guess banner**, **flag hint**, and **round summary**.
- **Vibrant Themes & Settings**: Switch live between **Tropical Daylight** (default), **Vibrant Sunset**, and **Aurora Pop**, plus `km`/`mi` distance units, synthesized Web Audio sounds, and idle globe auto-rotation.
- **Confetti, Share & Enhanced Stats**: Win confetti burst, spoiler-free share summary with emoji proximity row, Total Score, Best Round, per-difficulty wins, and recent win guess bar chart.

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
- `d3-geo` + `topojson-client` + `world-atlas` (`110m`)
- `flag-icons` + `lucide-react`
- Vitest + Testing Library + ESLint
