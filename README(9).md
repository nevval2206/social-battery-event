# Social Battery Event Recommender

This project is a data structures and algorithms capstone demo. It recommends events by first applying hard constraints, then ranking valid events by compatibility with the user's interests, mood, budget, social battery, and group-size comfort.

## Files

- `index.html` - no-install browser demo for presenting the app.
- `munich_events.json` - importable Munich event pack used by the browser demo.
- `social_battery_recommender.py` - clean Python implementation of the algorithm.
- `social_battery_event_recommender_capstone.ipynb` - original notebook write-up.
- `social battery event recommender.pdf` - existing slide/report export.

## How to Demo

Open `index.html` in a browser. For the location feature, serve it from localhost so the browser treats it as a secure context:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. Change the battery slider, budget, radius, time, mood, group size, interests, and search box. The app auto-imports `munich_events.json` when served locally. Use **Use Current Location** to search around your browser location, or type a place such as `Schwabing`, `Marienplatz`, or `Gasteig` and press **Use Typed Location**.

The demo shows:

- Top 3 ranked events.
- Restructured map-first interface with controls beside the map.
- A simplified dark tourist-style Leaflet map using a low-detail basemap, landmark labels, and cleaner recommendation pins.
- Top recommendations are shown by default; the full event layer is available through **Show All Events**.
- Munich places from OpenStreetMap/Overpass when available, with Munich fallback events when not.
- Text search across event names, tags, time, group size, energy, and free/paid status.
- Import of a larger Munich event pack from JSON.
- A gallery of all available Munich events with image headers.
- Click an event image or map marker to draw the path from the shown current location to that event.
- Rich map popups with event image, score, distance, tags, energy/capacity details, and route action.
- Expandable visual panels for DSA Lab, hash indexes, complexity, and algorithm/data-structure concepts.
- Live analysis cards under the map showing the current search state, candidate funnel, best recommendation, and path-model stats.
- A* route-search visualization and a shortest-path comparison card for BFS, Dijkstra, A*, and direct distance.
- How many events passed the hard constraints.
- Which events were rejected and why.
- Hash-table indexes for time, group size, and tags.
- A graph view connecting the user to interests and recommended events.
- A complexity panel for the major algorithm stages.

To show the Python version:

```bash
python3 social_battery_recommender.py
```

To run the checks:

```bash
python3 -m unittest -v
```

## DSA Points to Present

1. User profiles and event records are hash tables/dictionaries.
2. Secondary hash-table indexes map `time`, `group_size`, and `tag` values to event-id sets.
3. Interests and event tags are sets, so overlap is computed with set intersection.
4. The graph view is an adjacency-list model: user -> interests -> events.
5. Trie autocomplete suggests event names/tags from a prefix.
6. Spatial hashing groups nearby events into grid buckets.
7. BFS discovery expands from the current location into nearby event layers.
8. Dijkstra models shortest tourist path over landmarks and event nodes.
9. A* uses straight-line distance as a heuristic to aim route exploration toward the selected event.
10. A fixed-size min heap keeps the best `k` recommendations.
11. Time complexity is `O(n * t)` to build indexes and `O(c log k)` to rank candidates, where `c` is the candidate count after hash/set filtering.

## Suggested 15-Minute Flow

1. Problem and motivation: 2 minutes.
2. Data model and constraints: 3 minutes.
3. Map and nearby candidate generation: 2 minutes.
4. Hash indexes and graph model: 3 minutes.
5. Scoring formula and heap-based top-k ranking: 3 minutes.
6. Live demo and edge cases: 2 minutes.
