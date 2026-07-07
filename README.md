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
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000/index.html
```

## Main files

- `index.html` - browser UI, map, route display, group planner, and ECHO panel
- `munich_events.json` - enriched Munich event dataset
- `social_battery_recommender.py` - original Python recommender
- `echo_planner.py` - Python implementation of ECHO
- `test_social_battery_recommender.py` - original recommender tests
- `test_echo_planner.py` - ECHO tests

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

