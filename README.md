# Social Battery Smart Meetup Planner

This project combines a live Munich event map, a single-user recommendation engine, and a custom group-planning algorithm called **ECHO**.

## What ECHO does

**ECHO - Energy-Conscious Harmony Optimizer** is the custom algorithmic core for group meetup planning. It balances:

- multiple friends' locations
- social battery
- interest harmony
- budget fit
- time comfort
- travel fairness
- event energy and quietness
- meeting point quality

It is not just "closest event wins" or "run Dijkstra/A* and stop". Dijkstra and A* remain supporting tools for route display and reachability checks. ECHO makes the final group decision.

## How to run

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Project layout

- `app/` - Next.js App Router entry (`layout.tsx`, `page.tsx`, `globals.css`)
- `components/` - React components (map, controls, ECHO panel, results, DSA explanation panels)
- `hooks/useAppState.ts` - central app state, replacing the old page's single global `state` object
- `lib/` - pure algorithm/data modules:
  - `recommend.ts`, `echo.ts` - the single-user recommender and the ECHO group planner
  - `geo.ts`, `search.ts`, `trie.ts` - geometry, text search, and prefix-search helpers
  - `routing/` - OSRM/Overpass/A*/Dijkstra routing logic
  - `data/` - seed events, landmarks, manual locations
- `types/` - shared TypeScript types
- `public/munich_events.json` - enriched Munich event dataset, imported client-side
- `legacy/index.html` - the original single-file browser demo, kept for reference
- `python/` - standalone Python reference implementations and tests (not used by the app at runtime):
  - `social_battery_recommender.py` - original single-user recommender
  - `echo_planner.py` - Python implementation of ECHO
  - `test_social_battery_recommender.py`, `test_echo_planner.py` - tests for the above

## ECHO score

The browser and Python versions use the same idea:

```text
ECHO = 0.30 * interest_harmony
     + 0.25 * battery_fit
     + 0.20 * travel_fairness
     + 0.15 * budget_fit
     + 0.10 * time_comfort
     + meeting_point_bonus
     - penalties
```

## Harmony pruning

ECHO removes dominated plans. A plan is removed when another plan is:

- at least as good in ECHO score
- cheaper or equal
- shorter or equal
- fairer or equal

## Complexity

- Meeting point evaluation: `O(m * f)`
- Event compatibility: `O(e * f * t)`
- Plan generation: `O(m * e)`
- Harmony pruning: `O(p^2)`
- Ranking: `O(p log p)`

Total simple version:

```text
O(m*f + e*f*t + m*e + p^2 + p log p)
```
