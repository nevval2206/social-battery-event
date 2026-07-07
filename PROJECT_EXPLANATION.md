# Project Explanation: Social Battery Event Recommender

## Purpose of this file

This file explains the full project in simple English so that you can study it before your presentation. The goal is not only to say what the project does, but also to explain why each algorithm and data structure is used, where it appears in the code, and how the full program works from the user interface to the final recommendation and map visualization.

The project now has two main algorithmic layers:

1. A **browser demo** in `index.html`. This is the main presentation version. It contains the user interface, the Leaflet map, event filtering, scoring, route visualization, A* route logic, Dijkstra reachable-area search, map markers, route nodes, search suggestions, and visual DSA explanation panels.
2. A **clean Python algorithm version** in `social_battery_recommender.py`. This file focuses on the core recommendation logic without the browser map. It uses dataclasses, dictionaries, sets, hash indexes, and a heap-based top-k ranking method. The tests in `test_social_battery_recommender.py` check that the core recommendation logic works correctly.

The project also now includes **ECHO - Energy-Conscious Harmony Optimizer** in `echo_planner.py` and the browser ECHO panel. ECHO is the custom algorithmic part of the capstone. It is designed for group meetup planning and balances friend locations, battery, interests, budget, fairness, time, and meeting-point quality.

In a presentation, you can describe the project as:

> “This is a Data Structures and Algorithms capstone project that recommends Munich events based on the user’s mood, social battery, interests, budget, time, group comfort, distance, and capacity. It also visualizes the recommendations on a real map and demonstrates graph algorithms by showing A* routing to a selected event and Dijkstra search for events reachable within five minutes from any clicked point on the map. On top of that, it includes ECHO, a custom group-planning algorithm that balances battery, fairness, interests, budget, and time.”

## ECHO in one sentence

We wanted to go beyond standard textbook algorithms. Therefore, we designed our own project-specific algorithm called ECHO, which stands for Energy-Conscious Harmony Optimizer. ECHO is designed for group event planning. It does not only ask which event is closest or highest rated. It calculates how fair the meeting point is for all friends, how well the event matches the group’s social battery, whether the cost is acceptable for everyone, and whether the plan fits the available time. Then it removes dominated plans using Harmony Pruning and returns the most balanced group plan.

---

# 1. Project Overview

## What this project is

The project is called **Social Battery Event Recommender**. It is an event recommendation system for Munich. The idea is that people do not always want the most popular event or the nearest event. Sometimes they want something that matches their current energy level, mood, money, interests, available time, and comfort with different group sizes.

For example, a user with low social battery may not want a loud club night, even if it is nearby. They may prefer a calm book club, a museum evening, a relaxed walk, or a quiet film discussion. A user with high social battery may prefer a concert, street food hangout, DJ night, or social meetup. This project uses the user’s preferences to filter and score events, then shows the best options on a map.

The project is not just a simple list of events. It combines:

- recommendation logic,
- event filtering,
- scoring,
- hash-table indexes,
- sets,
- heap-based ranking,
- graph representation,
- A* route search,
- Dijkstra reachable-area search,
- map visualization,
- route node visualization,
- search suggestions,
- and a live browser demo.

## What problem it solves

The problem is: **How can we recommend events that actually fit a person’s current situation?**

Many event apps mainly show events by popularity, category, or distance. That is useful, but it is not enough. A user may be tired, have a small budget, only be free in the evening, dislike large crowds, or want an event related to books/art/music/food. The project solves this by using both **hard constraints** and **soft scoring**.

Hard constraints are rules that must be satisfied. For example:

- The event should not be over the user’s budget.
- The event should happen at the selected time.
- The event should still have capacity.
- The event should match the preferred group size.
- In the browser version, the event should be within the selected radius.

Soft scoring is used after filtering. It answers: among the valid events, which one fits the user best? The score uses interests, mood, social battery, budget, distance, and feedback.

## What the user can do with it

In the browser demo, the user can:

- adjust the **social battery** slider from 0 to 100,
- enter a **budget**,
- choose a **search radius**,
- search for keywords such as `art`, `jazz`, `museum`, `night`, or `free`,
- choose a manual Munich location such as `Schwabing`, `Marienplatz`, `Gasteig`, `Maxvorstadt`, or `Olympiapark`,
- use the browser’s current location if permission is allowed,
- choose an available time: `morning`, `afternoon`, `evening`, or `night`,
- choose a mood such as `calm`, `social`, `creative`, `focused`, `curious`, `cozy`, `active`, or `party`,
- choose a comfortable group size: `solo`, `small`, `medium`, or `large`,
- choose interest tags such as `music`, `art`, `food`, `books`, `games`, `film`, `museum`, `theatre`, `outdoor`, `indoor`, `creative`, and others,
- import more Munich events from `munich_events.json`,
- show only top recommendations or show all events,
- click an event marker or event card to show a route,
- view the selected route on a real map,
- see small node dots and 500-meter checkpoints on the route,
- click any random point on the map and run a Dijkstra 5-minute reachable-area search,
- switch the map into full-screen mode.

## Why it is useful

The project is useful because it turns a normal event list into a personalized decision tool. It does not only ask “what events exist?” It asks “which event fits this user right now?”

It is also useful as a Data Structures and Algorithms capstone because it demonstrates several important DSA ideas in a visible way:

- Dictionaries/hash maps are used to index events quickly.
- Sets are used to compare interests and tags.
- A heap is used to keep the best recommendations efficiently.
- Graphs are used for routes and reachable areas.
- A* is used when the destination is known.
- Dijkstra is used when we want all reachable places within a time limit.
- Sorting/ranking is used to display recommendations from best to worst.
- A trie is used for search suggestions.
- A spatial hash groups events by approximate map cells.

---

# 2. Main Features

## Event recommendation system

The main feature is the recommendation engine. In the browser demo, this is handled mainly by these functions in `index.html`:

- `update()`
- `recommend(user, k = 6)`
- `filterEventsBySearch(items, query)`
- `buildIndexes(items)`
- `indexedCandidates(user, indexes)`
- `reasons(user, event)`
- `score(user, event)`
- `pushTopK(heap, item, k)`
- `sortRecommendations(heap)`

In the Python version, the same core idea appears in:

- `normalize_profile(raw)`
- `normalize_event(raw)`
- `rejection_reasons(user, event)`
- `is_valid_event(user, event)`
- `build_hash_indexes(events)`
- `indexed_candidate_ids(user, indexes)`
- `compatibility_score(user, event)`
- `recommend_top_k(user, events, k=3)`

The system first filters impossible events, then scores possible events, then ranks them.

## Map visualization

The map is built with **Leaflet** in `index.html`. The function `initMap()` creates the map and uses a dark OpenStreetMap/CARTO tile layer. It also adds a metric scale in the bottom-left corner using:

```js
L.control.scale({
  metric: true,
  imperial: false,
  position: "bottomleft"
}).addTo(state.map);
```

This is important because the user can zoom in/out and still understand distances in meters/kilometers.

The map contains different layers:

- `eventLayer` for event markers,
- `landmarkLayer` for Munich landmarks,
- `routeLayer` for the route line,
- `routeNodeLayer` for route nodes/intersections/checkpoints,
- `userLayer` for the user/current location marker,
- `radiusLayer` for the search radius,
- `nearbyLayer` for the Dijkstra reachable-area visualization.

These layers make the map organized. Instead of drawing everything in one layer, the project can clear and redraw only the parts it needs.

## A* route from user location to selected event

When the user clicks an event, the function `selectEvent(eventId)` runs. It tries to draw a walking route from the current/user location to the selected event.

Important detail: in the current browser code, the project first tries to use the OSRM public route service to get a real walking route. If that route request works, the app uses the returned road geometry and labels the route algorithm as `A*` for the educational route analysis. If OSRM fails, the code falls back to the project’s own graph route logic:

- `fetchAStarRoute(start, target)` gets road geometry from Overpass/OpenStreetMap.
- It builds a road graph with nodes and adjacency lists.
- It snaps the origin and target to nearby road nodes.
- `runAStarOnGraph(graph, startId, targetId)` runs A* on that graph.

This means the route shown on the map follows road-shaped paths instead of just drawing a straight line.

## Dijkstra reachable-area search

Dijkstra is used for a different task: **finding what is reachable within 5 minutes from a clicked point**.

The user clicks any point on the map. `initMap()` listens for map clicks and calls:

```js
state.map.on("click", event => selectDijkstraPoint(event.latlng));
```

Then `selectDijkstraPoint(latlng)` stores the clicked point in `state.selectedDijkstraPoint`. When the user presses the Dijkstra search button, `runNearbyDijkstraSearch()` runs. It builds or fetches a road graph and then calls:

```js
dijkstraReachable(graph, searchLimitSeconds)
```

The limit is `state.dijkstraTimeLimitSeconds`, which is set to `300`, meaning 300 seconds = 5 minutes.

## Event filtering and scoring

Filtering is done with hard constraints in `reasons(user, event)`. The browser version rejects an event if:

- it is over budget,
- it is at the wrong time,
- it has no capacity,
- it has the wrong group size,
- it is outside the selected radius.

Scoring is done in `score(user, event)`. It gives points for:

- matching interests,
- matching mood,
- social battery and event energy compatibility,
- budget left,
- closeness/distance,
- user feedback from Like/Dislike,
- low-battery calm bonus.

## Nodes/intersections visualization

After a route is drawn, `renderRouteGraphNodes(routeLatLngs)` shows educational route nodes over the route. It uses route intersections from OpenStreetMap when possible, and fallback route intersections if the live request fails. It also places larger checkpoint labels every 500 meters using `pointAtRouteDistance()` and `formatRouteDistance()`.

This is useful for presentation because the route is not just a line; it becomes a graph. You can explain that roads are modeled as nodes and edges.

## Full-screen map option

The map has a full-screen button. The function `toggleMapFullscreen()` toggles the CSS class `is-fullscreen` on the map wrapper. When the map becomes full screen, it calls `state.map.invalidateSize()` so Leaflet redraws correctly.

This is useful during a live demo because the audience can see the route and nodes more clearly.

## Other important features

The project also includes:

- search suggestions using a trie: `buildTrie()`, `trieSuggestions()`, `updateSearchSuggestions()`;
- imported event data from `munich_events.json` using `importMoreEvents()`;
- live nearby places from OpenStreetMap/Overpass using `loadNearbyEvents()`;
- fallback generated nearby events using `fallbackEventsNear()` when live lookup fails;
- a recommendation graph visualization using `renderGraph()`;
- DSA explanation cards using `renderAlgorithmPanel()`, `renderComplexityPanel()`, and `renderDsaLab()`;
- tests in `test_social_battery_recommender.py` for the Python algorithm.

---

# 3. How the Recommendation System Works

## What inputs the user gives

The browser version collects the user profile in the `update()` function. Every time the user changes a slider, input, select box, or interest button, `update()` rebuilds the result.

The user object in `update()` looks like this:

```js
const user = {
  battery: Number(document.querySelector("#battery").value),
  budget: Number(document.querySelector("#budget").value),
  radiusKm: Number(document.querySelector("#radius").value),
  searchQuery: document.querySelector("#eventSearch").value,
  time: document.querySelector("#time").value,
  mood: document.querySelector("#mood").value,
  group: state.group,
  interests: state.interests
};
```

So the important inputs are:

- **battery**: social battery from 0 to 100,
- **budget**: maximum money the user wants to spend,
- **radiusKm**: how far the user is willing to go,
- **searchQuery**: text search input,
- **time**: selected available time,
- **mood**: selected mood,
- **group**: preferred group size,
- **interests**: selected interest tags.

The Python version uses a similar structure in the `UserProfile` dataclass:

```py
@dataclass(frozen=True)
class UserProfile:
    user_id: str
    mood: str
    social_battery: int
    budget: int
    available_time: str
    interests: frozenset[str]
    preferred_group_size: str
```

The Python `normalize_profile(raw)` function converts a raw dictionary into a validated `UserProfile`. It also checks that `social_battery` is between 0 and 100.

## What event data looks like

Events have fields such as:

- `id` / `event_id`,
- `name`,
- `cost`,
- `time`,
- `capacity`,
- `group`,
- `tags`,
- `energy`,
- `lat`,
- `lon`,
- `source`.

An example from `munich_events.json` is:

```json
{
  "id": "IMP006",
  "name": "Lost Weekend Book Club",
  "cost": 5,
  "time": "evening",
  "capacity": true,
  "group": "small",
  "tags": ["books", "calm", "indoor"],
  "energy": "low",
  "lat": 48.1514,
  "lon": 11.5802,
  "source": "imported"
}
```

This event is cheap, evening, small-group, calm, book-related, and low-energy. It is a very good candidate for a user with low social battery who likes books or calm indoor events.

## How events are filtered

The browser version begins by applying text search:

```js
const searchedEvents = filterEventsBySearch(events, user.searchQuery);
```

`filterEventsBySearch()` creates a searchable string from the event name, time, group, energy, source, free/paid status, and tags. If the user searches for `museum evening free`, all terms must appear somewhere in that searchable text.

After text search, the code builds indexes:

```js
const indexes = buildIndexes(searchedEvents);
```

The index maps are:

- `byId`: event id -> event object,
- `byTime`: time -> set of event ids,
- `byGroup`: group -> set of event ids,
- `byTag`: tag -> set of event ids.

Then it finds likely candidates with `indexedCandidates(user, indexes)`:

```js
const timeSet = indexes.byTime.get(user.time) || new Set();
const groupSet = indexes.byGroup.get(user.group) || new Set();
const interestSet = unionSets([...user.interests].map(interest => indexes.byTag.get(interest)));
const base = intersection(timeSet, groupSet);
return interestSet.size ? intersection(base, interestSet) : base;
```

This is a strong DSA part. Instead of checking every event in detail first, the code jumps directly to matching buckets and uses set intersection.

After candidate generation, `reasons(user, event)` checks hard constraints:

```js
if (event.cost > user.budget) found.push("over budget");
if (event.time !== user.time) found.push("wrong time");
if (!event.capacity) found.push("full capacity");
if (event.group !== user.group) found.push("group-size mismatch");
if (distanceKm(state.location, event) > user.radiusKm) found.push("outside radius");
```

If `reasons()` returns any reason, the event is rejected.

The Python version has the same idea in `rejection_reasons(user, event)`, but it does not include distance because the Python file is the clean non-map version. It checks budget, time, capacity, and group size.

## How events are scored

After filtering, each valid event is scored with `score(user, event)` in `index.html`.

The score components are:

```js
const components = {
  interests: matches.length * 18,
  mood: event.tags.includes(user.mood) ? 16 : 0,
  energy: Math.max(0, 30 - energyDistance * 0.45),
  budget: 14 * ((user.budget - event.cost) / Math.max(user.budget, 1)),
  distance: distancePoints,
  feedback: state.feedback[event.id] || 0,
  lowBatteryBonus: user.battery < 45 && event.tags.includes("calm") ? 8 : 0
};
```

Then all components are added and normalized to a 0-100 integer:

```js
const rawTotal = Object.values(components).reduce((sum, value) => sum + value, 0);
const total = Math.max(0, Math.min(100, Math.round(rawTotal)));
```

This makes the result easy to explain in the UI: each event gets a percentage score.

## Why mood matters

Mood matters because the same person can want different things on different days. If the user selects `calm`, then events tagged `calm` receive a mood bonus. If the user selects `party`, then party events can score better. This makes the recommendation feel more personal.

## Why interests matter

Interests are one of the strongest parts of the score. Each matching interest gives 18 points. If the user chooses `books` and `calm`, an event with both tags can get a strong score. The code uses sets and tag arrays to make this comparison simple and fast.

## Why budget matters

Budget is both a hard constraint and a scoring factor. If an event is over the user’s budget, it is rejected. If it is under budget, it can receive budget points based on how much money is left. A free or cheap event can be more attractive to a student user.

## Why distance matters

In the browser version, distance is important in two ways. First, an event outside the selected radius is rejected. Second, events closer to the user get distance points. The function `distanceKm(a, b)` calculates geographic distance using the haversine formula.

Distance is not the only factor. A slightly farther event may still win if it matches the user’s mood and interests better. This is good because the project does not behave like a simple “nearest event” app.

## Why social battery matters

Social battery is a 0-100 value. The code maps event energy levels to approximate numbers:

```js
const ENERGY_SCORE = { low: 25, medium: 55, high: 90 };
```

Then it compares the user’s social battery with the event energy level. If the user has low battery, low-energy events score better. If the user has high battery, high-energy events score better.

The code also has a special calm bonus:

```js
lowBatteryBonus: user.battery < 45 && event.tags.includes("calm") ? 8 : 0
```

So low-battery users get extra help finding calm events.

## Why capacity matters

Capacity is a hard constraint. If an event has no capacity, the user should not be recommended that event. In the Python code, `capacity_available` is checked. In the browser code, `capacity` is checked.

## How the best recommendation is selected

The browser version uses a fixed-size heap. Inside `recommend(user, k = 6)`, valid candidates are scored and inserted into a heap using `pushTopK(heap, item, k)`. The heap keeps only the best `k` recommendations.

This is better than sorting every event when you only need the top few. For example, if there are 10,000 events and the UI only needs the top 6, a heap can keep memory small and avoid fully sorting every item.

The Python version uses the standard `heapq` library in `recommend_top_k()`:

```py
heappush(heap, item)
heappushpop(heap, item)
```

The returned list is sorted from highest score to lowest score before being displayed.

---

# 4. Algorithms Used

## A*

### Why we chose it

A* is used when the destination is known. In this project, when the user selects one specific event, the start point and target point are both known. A* is a good choice because it does not search blindly. It uses a heuristic to guide the search toward the destination.

The heuristic in this project is straight-line geographic distance from a node to the target. This is useful because even though the route should follow roads, the straight-line distance gives a good estimate of which direction is promising.

### Where it is used in the code

A* appears in several places in `index.html`:

- `aStarPath(start, target)` is an educational simplified A* function using the start, landmarks, and target.
- `fetchAStarRoute(start, target)` builds a road graph from Overpass/OpenStreetMap for fallback route search.
- `runAStarOnGraph(graph, startId, targetId)` runs A* on a graph.
- `analyzeRouteGraph(routePoints)` uses A* to analyze the route graph overlay.
- `selectEvent(eventId)` triggers the route process when an event is selected.

### How it works in this project

A* keeps track of:

- `g`: the best known distance from the start node to the current node,
- `h`: the heuristic estimate from the current node to the target,
- `f = g + h`: the estimated total route cost,
- `previous` / `cameFrom`: how to reconstruct the final path.

In `runAStarOnGraph()`, the algorithm starts with the start node in the `open` set. It repeatedly chooses the node with the lowest `f` value, relaxes its edges, and updates the best known distances. When it reaches the target, it reconstructs the route with `reconstructGraphPath()`.

### What problem it solves

It solves the problem of finding a good path from the user’s location to one selected event. This is a single-source, single-target route problem.

### Time complexity

For an optimized A* implementation using a priority queue, the typical complexity is:

- Time: `O((V + E) log V)`
- Space: `O(V + E)`

where:

- `V` is the number of graph nodes,
- `E` is the number of graph edges.

In the current JavaScript implementation, the `open` set is sorted/scanned to find the smallest `f` value:

```js
const currentId = [...open].sort((a, b) => f.get(a) - f.get(b))[0];
```

This is simpler to understand for a capstone demo, but it is less efficient than a binary heap. For the current project size, this is acceptable. If the road graph becomes much larger, the project could improve A* by replacing the sorted set selection with a priority queue.

## Dijkstra

### Why we chose it

Dijkstra is used when we do not have just one target. In the reachable-area feature, the user clicks a random point on the map and asks: **Which events can I reach within 5 minutes from here?**

This is not a single-target problem. It is a “find all reachable nodes within a cost limit” problem. Dijkstra is perfect for this because it expands outward in order of shortest travel time.

### Where it is used in the code

Dijkstra appears in `index.html` in these functions:

- `dijkstraPath(start, target)` for a simplified shortest-path comparison using landmarks,
- `runDijkstraOnRouteGraph(graph)` for educational comparison on a route graph,
- `dijkstraReachable(graph, limitKm)` for the 5-minute reachable-area search,
- `runNearbyDijkstraSearch()` to run the search after the user clicks a point,
- `fetchRoadGraph(origin, searchEvents)` to build a real road graph near the clicked point,
- `buildNearbyRoadGraph(origin, searchEvents)` as a local fallback graph.

Important note: the parameter name in `dijkstraReachable(graph, limitKm)` is currently `limitKm`, but in the actual reachable-area feature the value passed is `searchLimitSeconds = 300`. The edge weights in the reachable-area graph are seconds, because `fetchRoadGraph()` and `buildNearbyRoadGraph()` use `roadSeconds()`. So in explanation, say the Dijkstra limit is **300 seconds**, even though the parameter name could be clearer.

### How it works in this project

The Dijkstra reachable search works like this:

1. The user clicks a point on the map.
2. `selectDijkstraPoint(latlng)` stores that point.
3. The user presses the Dijkstra button.
4. `runNearbyDijkstraSearch()` selects nearby candidate events.
5. The project tries to build a real road graph with `fetchRoadGraph()`.
6. If that fails, it builds a fallback graph with `buildNearbyRoadGraph()`.
7. The clicked point is connected/snapped to the nearest road node.
8. `dijkstraReachable(graph, 300)` expands through the graph.
9. Every event node with distance/time <= 300 seconds is considered reachable.
10. `renderNearbySearch()` draws the spider-web style reachable network on the map.

### What problem it solves

It solves the “reachable within a time limit” problem. It answers:

> “Starting from this random map point, which events can I reach in five minutes using the road network?”

### Time complexity

With a priority queue, Dijkstra is normally:

- Time: `O((V + E) log V)`
- Space: `O(V + E)`

In the current JavaScript implementation, the unvisited set is sorted each loop:

```js
const currentId = [...unvisited].sort((a, b) => distances.get(a) - distances.get(b))[0];
```

This is simpler for explanation but less efficient than a heap. For the demo size, it is okay. For larger graphs, a priority queue would improve it.

## Sorting / ranking

### Why we chose it

After events are scored, the best ones must be shown first. Ranking helps the user immediately see the strongest recommendations.

### Where it is used

In `index.html`, sorting/ranking appears in:

- `sortRecommendations(heap)`
- `renderEventGallery(result, user)`
- `renderNearbyList(result, user)`
- `filterEventsBySearch()` combined with recommendation sorting

In Python, ranking appears in `recommend_top_k()` after the heap is built:

```py
ranked = [item[2] for item in sorted(heap, key=lambda item: item[0], reverse=True)]
```

### How it works in this project

The project first uses a heap to keep the best `k` items, then sorts only those `k` items for display. This means the final UI order is clean: highest score first.

### Complexity

If `c` is the number of valid candidates and `k` is the number of recommendations:

- Heap ranking: `O(c log k)`
- Final sorting of top k: `O(k log k)`
- Space: `O(k)` for the heap

## Hash maps / dictionaries

### Why we chose them

Hash maps allow fast lookup. Instead of scanning all events every time, the project can jump directly to a bucket, such as all `evening` events or all `small` group events.

### Where they are used

In `index.html`:

- `buildIndexes(items)` creates `Map` objects: `byId`, `byTime`, `byGroup`, `byTag`.
- `state.feedback` stores feedback scores by event id.
- `MANUAL_LOCATIONS` stores known place names and their coordinates.
- `ENERGY_SCORE` maps energy labels to numbers.

In `social_battery_recommender.py`:

- `build_hash_indexes(events)` returns dictionaries for `by_time`, `by_group_size`, and `by_tag`.
- `components` in `compatibility_score()` stores score parts.
- `rejected` in `recommend_top_k()` maps event names to rejection reasons.

### Complexity

Average lookup/insert/delete in a hash map is:

- Time: `O(1)` average
- Space: `O(n)` for stored entries

## Sets

### Why we chose them

Sets are perfect for interests and tags because we want to know overlap quickly. A user can have interests like `{music, art, food}` and an event can have tags like `{art, calm, creative}`. The overlap is `{art}`.

### Where they are used

In `index.html`:

- `state.interests` is a `Set`.
- `indexedCandidates()` uses set intersection.
- `unionSets()` combines event-id sets for selected interests.
- `rankedIds` is a set of recommended event ids.
- Dijkstra and A* use sets for `open`, `closed`, and `unvisited`.

In Python:

- `UserProfile.interests` is a `frozenset`.
- `Event.tags` is a `frozenset`.
- `matching_interests = user.interests & event.tags` computes overlap.
- indexes store sets of event ids.

### Complexity

For average set operations:

- Membership test: `O(1)` average
- Insert: `O(1)` average
- Intersection: `O(min(a, b))`, where `a` and `b` are set sizes
- Space: `O(n)`

## Priority queue / heap

### Why we chose it

A heap is used to keep the top `k` recommendations efficiently. If the app only needs the top 6 recommendations, it does not need to fully sort every candidate.

### Where it is used

In `index.html`, the heap is implemented manually with:

- `compareItems(a, b)`
- `bubbleUp(heap, index)`
- `bubbleDown(heap, index)`
- `pushTopK(heap, item, k)`

In `social_battery_recommender.py`, Python’s built-in `heapq` is used:

- `heappush()`
- `heappushpop()`

### Complexity

For each candidate:

- Insert/update heap: `O(log k)`
- Heap space: `O(k)`

For `c` candidates:

- Total top-k ranking: `O(c log k)`

## Trie

### Why we chose it

The trie supports search suggestions. It is useful when the user types a prefix in the search box. For example, typing `mu` can suggest `museum` or an event name containing that prefix.

### Where it is used

In `index.html`:

- `buildTrie(words)`
- `trieSuggestions(root, prefix, limit = 8)`
- `updateSearchSuggestions(query)`
- `countTrieNodes(node)`

### Complexity

If `m` is the length of the prefix:

- Prefix lookup: `O(m)`
- Space: proportional to total characters stored in the trie

## Spatial hash

### Why we chose it

A spatial hash groups events into approximate grid cells based on latitude and longitude. It is useful for explaining how map-based event search can avoid checking every point in a large city.

### Where it is used

In `index.html`:

- `spatialHash(eventsToIndex, cellSizeKm = 2)`

### Complexity

- Building the grid: `O(n)`
- Average bucket lookup: close to `O(1)` for the cell, depending on data distribution
- Space: `O(n)`

---

# 5. A* Route Explanation

## Why A* is used for the route to the selected event

A* is best when we have one clear destination. In this project, once the user clicks an event, the problem becomes:

> “Find a route from the user’s current location to this selected event.”

Because the target is known, A* can use a heuristic. The heuristic is the straight-line distance from a road node to the event. This helps the algorithm focus toward the destination instead of exploring equally in all directions.

Dijkstra would also find the shortest path, but it does not know which direction is promising. It expands based only on known distance from the start. A* uses both known distance and estimated remaining distance.

## How the route is triggered

The user can trigger a route by:

- clicking an event marker on the map,
- clicking an event image/card,
- clicking the “Show recommended route” or “Show route” button.

All of these actions eventually call:

```js
selectEvent(event.id)
```

`selectEvent(eventId)` stores the selected event id and resets previous route state:

- `state.selectedEventId`
- `state.routePoints`
- `state.routeDistanceKm`
- `state.routeMode`
- `state.routeAlgorithm`
- `state.routeAnalysis`
- `state.routeIntersections`
- `state.nearbySearch`

Then it starts route calculation.

## How it uses the road graph

The route process has two levels.

First, the code tries OSRM:

```js
https://router.project-osrm.org/route/v1/foot/{start};{event}
```

If OSRM returns a route, the project gets a real walking route as a list of coordinates. This gives a road-following path.

If OSRM fails, the project uses its own fallback route graph:

1. `fetchAStarRoute(start, target)` sends a query to Overpass/OpenStreetMap for roads in a bounding box around the start and target.
2. It turns road geometry points into graph nodes.
3. It connects consecutive road geometry points with weighted edges.
4. It attaches the origin and target points to their nearest road nodes.
5. `runAStarOnGraph()` finds a path through the graph.

The road graph is represented with:

- `nodes`: an array of graph nodes with `lat`, `lon`, `id`, and `kind`,
- `adjacency`: a `Map` where each node id maps to neighboring node ids and edge weights.

## Why the route should follow real roads instead of being a straight line

A straight line between the user and an event is not realistic. People cannot walk through buildings, rivers, private areas, or blocked streets. A road-following route is more realistic because it follows a network of paths and streets.

For example, if a museum is 800 meters away in straight-line distance, the walking distance may be 1.1 km because the user must follow roads and crossings. This is why the map route is stronger than a simple line.

## How the final path is drawn on the map

After route points are created, `renderMap(result, user)` draws them with Leaflet:

```js
const routeLatLngs = state.routePoints.map(point => [point.lat, point.lon]);
L.polyline(routeLatLngs, ...).addTo(state.routeLayer);
```

The code draws a darker shadow line and a brighter main route line. Then it calls:

```js
renderRouteGraphNodes(routeLatLngs);
```

This adds small dots for route nodes/intersections and larger checkpoint labels every 500 meters. The route becomes both a map feature and a graph visualization.

---

# 6. Dijkstra Search Explanation

## Dijkstra is used for reachable-area search, not the main recommended route

This is one of the most important presentation points.

A* and Dijkstra are both shortest-path algorithms, but this project uses them for different tasks:

- **A***: used for the selected event route, because the target is known.
- **Dijkstra**: used for reachable-area search, because the target is not one event. We want all events reachable within 5 minutes.

So you can explain:

> “A* answers: how do I get to this one selected event? Dijkstra answers: from this clicked point, what can I reach within five minutes?”

## How the user clicks a random point on the map

In `initMap()`, the code listens to map clicks:

```js
state.map.on("click", event => selectDijkstraPoint(event.latlng));
```

When the user clicks, `selectDijkstraPoint(latlng)` stores the clicked coordinate:

```js
state.selectedDijkstraPoint = { lat: latlng.lat, lon: latlng.lng };
```

The UI then tells the user to press the Dijkstra search button.

## How the clicked point is snapped to the nearest road node

A clicked point can be anywhere: on a road, in a park, inside a building, or slightly away from the road network. Dijkstra needs a graph node as a start point. The code solves this by snapping/connecting the clicked point to a nearby road node.

In `fetchRoadGraph(origin, searchEvents)`, the helper `nearestRoadId(point)` finds the nearest road node. Then `attachPoint(origin, "origin")` connects the clicked origin to that nearest road node.

The result stores:

```js
snappedOrigin: nodes[originSnap.nearest.id]
```

Then `renderNearbySearch()` can show both:

- the clicked start point,
- the snapped road node.

This is a strong explanation point because it shows that map coordinates must be connected to the graph before graph algorithms can work.

## How Dijkstra expands like a spider web

Dijkstra starts from the origin node with distance/time 0. Then it repeatedly chooses the unvisited node with the smallest current distance/time. It relaxes its edges and continues outward.

Because it expands through roads, the result looks like a spider web. It follows streets and intersections instead of expanding as a perfect circle.

In the code, this expansion is in `dijkstraReachable()`:

```js
const currentId = [...unvisited].sort((a, b) => distances.get(a) - distances.get(b))[0];
const currentDistance = distances.get(currentId);
if (!Number.isFinite(currentDistance) || currentDistance > limitKm) break;
```

The algorithm stops when the next closest node is already beyond the time limit.

## How it finds events reachable within 5 minutes

The Dijkstra time limit is stored in:

```js
state.dijkstraTimeLimitSeconds = 300
```

`runNearbyDijkstraSearch()` passes this value to `dijkstraReachable()`. The graph edges use walking time in seconds, calculated with:

```js
function roadSeconds(a, b) {
  return (distanceKm(a, b) * 1000) / WALKING_MPS;
}
```

`WALKING_MPS` is `1.4`, meaning the app assumes a walking speed of about 1.4 meters per second.

After Dijkstra returns reachable nodes, the code filters event nodes:

```js
const reachableEvents = reachable.filter(node => node.kind === "event" && node.event);
```

Then it sorts them by Dijkstra time and displays them in the nearby list.

## Why the result is irregular instead of a perfect circle

If we used only straight-line distance, a 5-minute reachable area would look like a circle around the clicked point. But real movement depends on roads. Some directions have many connected streets; other directions may be blocked by buildings, parks, rivers, or missing paths.

That is why the Dijkstra result is irregular. It expands through the road graph, not through empty air. This makes the result more realistic and more algorithmically interesting.

---

# 7. Map and Visualization

## How the map works

The map is created by `initMap()` in `index.html`. It uses Leaflet and a dark basemap:

```js
L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png", ...)
```

The map is limited to Bavaria bounds with `BAVARIA_BOUNDS`, and the default location is Munich city center:

```js
const DEFAULT_LOCATION = { lat: 48.137154, lon: 11.576124, label: "Munich city center" };
```

The map has multiple layers so that different visuals can be cleared and redrawn independently.

## Event markers

Event markers are created with `createPinIcon(className)` and added in `renderMap()`. Recommended events get a different style from normal events. The selected event also gets a special marker style.

When the user clicks a marker, the popup opens and the route is selected:

```js
.on("click", leafletEvent => {
  L.DomEvent.stop(leafletEvent);
  marker.openPopup();
  selectEvent(event.id);
})
```

This makes the map interactive, not just decorative.

## Route drawing

Routes are stored in `state.routePoints`. `renderMap()` turns them into Leaflet coordinates and draws a polyline.

The project draws:

- a shadow route line,
- a main route line,
- route nodes/intersections,
- 500-meter checkpoint labels.

This helps explain that a route is a sequence of graph nodes connected by edges.

## Reachable Dijkstra area

The Dijkstra result is stored in `state.nearbySearch`. It includes:

- `origin`: clicked point,
- `snap`: snapped road node,
- `events`: reachable event list,
- `edges`: reachable road edges,
- `nodes`: reachable road nodes,
- `nodeCount`: total reachable nodes,
- `limitSeconds`: 300,
- `source`: real OSM roads or local fallback graph.

`renderNearbySearch()` draws the reachable edges, road nodes, clicked point, and snapped node. The visual result looks like a web spreading from the clicked location.

## Nodes/intersections

The project visualizes nodes in two contexts:

1. **Route nodes**: drawn by `renderRouteGraphNodes()` on the selected event route.
2. **Dijkstra nodes**: drawn by `renderNearbySearch()` for reachable road nodes.

This is useful because many students talk about graphs only abstractly. This project shows them on the map.

## Why overlapping markers should be avoided

If every event, landmark, route node, Dijkstra node, and checkpoint is always visible, the map becomes crowded. It becomes difficult to understand what the user is looking at.

The project avoids this by showing different levels of detail depending on the mode:

- Before a route is selected, it shows landmarks and top recommendations.
- If `Show All Events` is enabled, it shows more event markers.
- After a route is selected, it focuses on the selected event and route.
- During Dijkstra search, it focuses on reachable events and reachable road nodes.

This improves the user experience and also makes the presentation easier.

## Why the map becomes cleaner after choosing “Show route”

In `renderMap()`, the code checks:

```js
const routeIsActive = Boolean(state.selectedEventId);
const dijkstraIsActive = Boolean(state.nearbySearch);
```

If a route is active, the visible events are reduced mainly to the selected event. This is done on purpose. The route should be the focus, so the map hides unnecessary markers. That makes the route easier to read.

---

# 8. Data Structures

## Lists / arrays

### What they store

Arrays store ordered collections such as:

- the full event list `events`,
- the `LANDMARKS` list,
- route coordinate points in `state.routePoints`,
- graph nodes in `nodes`,
- ranked recommendations,
- rejected events,
- search results,
- event tags.

### Why they are useful

Arrays are simple, ordered, and easy to iterate through. They are used whenever the code needs to display items in order or process all items.

### Where they appear

- `events = [...]` in `index.html`,
- `LANDMARKS = [...]` in `index.html`,
- `routePoints` in `state`,
- `demo_data()` in `social_battery_recommender.py`,
- test cases in `test_social_battery_recommender.py`.

## Dictionaries / hash maps

### What they store

Dictionaries and maps store key-value relationships:

- event id -> event,
- time -> event id set,
- group -> event id set,
- tag -> event id set,
- location name -> coordinates,
- energy label -> energy number,
- event id -> feedback score,
- graph node id -> adjacency list.

### Why they are useful

They allow fast lookup. For example, `byTime.get("evening")` immediately returns evening events.

### Where they appear

- `buildIndexes()` in `index.html`,
- `build_hash_indexes()` in Python,
- `MANUAL_LOCATIONS`,
- `ENERGY_SCORE`,
- `state.feedback`,
- graph `adjacency` maps.

## Sets

### What they store

Sets store unique values:

- selected user interests,
- event id buckets in indexes,
- open/closed/unvisited nodes in graph algorithms,
- recommended event ids,
- seen event ids or coordinate keys.

### Why they are useful

They prevent duplicates and allow fast membership checks. They also make intersection easy.

### Where they appear

- `state.interests = new Set([...])`,
- `intersection(left, right)`,
- `unionSets(sets)`,
- Python `frozenset` for interests and tags,
- Dijkstra and A* node sets.

## Graph representation

### What it stores

A graph stores nodes and edges. In this project, graph nodes can represent:

- road points,
- intersections,
- landmarks,
- the user origin,
- a selected event,
- events reachable from a clicked point.

Edges represent possible movement between nodes. Edge weights represent either distance in kilometers or walking time in seconds, depending on the graph.

### Why it is useful

Routes and reachable areas are naturally graph problems. Roads can be modeled as nodes and edges, and algorithms like A* and Dijkstra can work on that representation.

### Where it appears

- `fetchAStarRoute()` builds a road graph for A* fallback routing,
- `fetchRoadGraph()` builds a road graph near a clicked point for Dijkstra,
- `buildNearbyRoadGraph()` builds a fallback graph,
- `buildRouteGraph()` builds an educational graph from the route points,
- `build_recommendation_graph()` in Python builds a user-interest-event graph.

## Priority queue / heap

### What it stores

The heap stores the best recommendation candidates. Each item contains an event and its score.

### Why it is useful

It keeps only the top `k` events. This is memory-efficient and avoids sorting every candidate.

### Where it appears

- `pushTopK()` in `index.html`,
- `recommend_top_k()` in Python using `heapq`.

## Event objects/data

### What they store

Event objects store all event information needed for filtering, scoring, and mapping:

- name,
- cost,
- time,
- capacity,
- group size,
- tags,
- energy,
- latitude,
- longitude,
- source.

### Why they are useful

The event object is the central data unit of the project. Every algorithm uses event data in some way.

### Where they appear

- inline event list in `index.html`,
- imported pack in `munich_events.json`,
- `Event` dataclass in Python.

## Trie

### What it stores

The trie stores words used for search suggestions, including event names, tags, times, group sizes, energy levels, and the word `free`.

### Why it is useful

It supports prefix-based suggestions as the user types.

### Where it appears

- `buildTrie()`,
- `trieSuggestions()`,
- `updateSearchSuggestions()`.

## Spatial hash

### What it stores

The spatial hash stores event ids in approximate geographic grid cells.

### Why it is useful

It demonstrates how location-based systems can group nearby points efficiently.

### Where it appears

- `spatialHash(eventsToIndex, cellSizeKm = 2)`.

---

# 9. Code Structure

## `index.html`

This is the main browser demo. It contains:

- HTML layout,
- CSS styling,
- JavaScript logic,
- Leaflet map setup,
- recommendation engine,
- graph algorithms,
- route visualization,
- Dijkstra search,
- event cards,
- DSA explanation panels.

Important parts:

### Constants and state

- `ENERGY_SCORE`
- `WALKING_MPS`
- `GROUPS`
- `INTERESTS`
- `DEFAULT_LOCATION`
- `BAVARIA_BOUNDS`
- `MUNICH_VIEW_BOUNDS`
- `LANDMARKS`
- `MANUAL_LOCATIONS`
- `events`
- `state`

The `state` object stores the current UI and map state, such as selected group, interests, location, selected event, route points, Dijkstra point, map layers, imported events, and feedback.

### Utility functions

- `toRad(value)` converts degrees to radians.
- `distanceKm(a, b)` computes geographic distance.
- `roadSeconds(a, b)` converts distance to walking time using `WALKING_MPS`.
- `isInsideBounds(point, bounds)` checks if a location is inside Bavaria.
- `escapeHtml(value)` protects popup/UI text from HTML injection.

### Search and import functions

- `searchableText(event)` creates searchable text for an event.
- `filterEventsBySearch(items, query)` filters by search terms.
- `mergeEvents(nextEvents)` merges new events by id.
- `importMoreEvents(silent = false)` imports `munich_events.json`.
- `buildTrie(words)`, `trieSuggestions()`, and `updateSearchSuggestions()` handle search suggestions.

### Recommendation functions

- `buildIndexes(items)` builds hash-map indexes.
- `intersection(left, right)` computes set intersection.
- `unionSets(sets)` combines sets.
- `indexedCandidates(user, indexes)` finds likely candidates.
- `reasons(user, event)` applies hard constraints.
- `score(user, event)` calculates compatibility score.
- `pushTopK(heap, item, k)` keeps top recommendations.
- `recommend(user, k = 6)` returns ranked recommendations and rejected events.

### Map functions

- `initMap()` creates the Leaflet map and layers.
- `renderMap(result, user)` redraws markers, route, route nodes, and Dijkstra layer.
- `createPinIcon()`, `createUserIcon()`, `createLandmarkIcon()` create marker icons.
- `popupHtml()` creates event popup content.
- `toggleMapFullscreen()` toggles full-screen map mode.

### Route and graph functions

- `selectEvent(eventId)` starts route calculation.
- `fetchAStarRoute(start, target)` builds a road graph for fallback A* routing.
- `runAStarOnGraph(graph, startId, targetId)` runs A* on a graph.
- `buildRouteGraph(routePoints)` creates route nodes/intersections.
- `analyzeRouteGraph(routePoints)` analyzes route graph using A*.
- `renderRouteGraphNodes(routeLatLngs)` draws nodes and 500m checkpoint labels.
- `fetchRouteIntersections(routePoints)` tries to find real road intersections.
- `fallbackRouteIntersections(routePoints)` creates fallback nodes if live intersection lookup fails.

### Dijkstra functions

- `selectDijkstraPoint(latlng)` stores a clicked map point.
- `fetchRoadGraph(origin, searchEvents)` builds a real road graph near the clicked point.
- `buildNearbyRoadGraph(origin, searchEvents)` builds a fallback graph.
- `dijkstraReachable(graph, limitKm)` finds nodes reachable within the time limit.
- `runNearbyDijkstraSearch()` runs the Dijkstra reachable search.
- `renderNearbySearch()` draws the reachable graph.

### Rendering functions

- `renderNearbyList(result, user)` shows nearby/reachable events.
- `recommendationCard(item, index, user)` creates a recommendation card.
- `renderResults(result, user)` shows rejected events.
- `renderEventGallery(result, user)` shows all events when enabled.
- `renderGraph(result, user)` draws the user-interest-event graph.
- `renderHashTables(indexes)` shows index buckets.
- `renderComplexityPanel(result)` explains complexity.
- `renderAlgorithmPanel(result)` shows DSA concept cards.
- `renderMunichAtlas(result, user, trieStats)` shows visual summary cards.
- `renderDsaLab(result, user, trieStats)` shows DSA demo visuals.
- `update()` coordinates the entire UI refresh.

## `munich_events.json`

This file contains additional Munich events. It is imported by the browser demo when the app is served from localhost.

Each event uses fields such as:

- `id`
- `name`
- `cost`
- `time`
- `capacity`
- `group`
- `tags`
- `energy`
- `lat`
- `lon`
- `source`

The function `importMoreEvents()` fetches this file and merges the events into the main `events` array.

## `README.md`

The README explains how to run the demo. The main command is:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000/index.html
```

This is important because browser location features and local JSON import work better from localhost than from a direct file path.

## `social_battery_recommender.py`

This is the clean Python implementation of the recommendation algorithm. It is useful for explaining the algorithm without UI complexity.

Important classes:

- `UserProfile`
- `Event`
- `Recommendation`

Important functions:

- `normalize_profile(raw)` validates and normalizes user data.
- `normalize_event(raw)` validates and normalizes event data.
- `rejection_reasons(user, event)` returns hard-constraint rejection reasons.
- `is_valid_event(user, event)` checks if an event passes hard constraints.
- `build_hash_indexes(events)` builds dictionary/set indexes.
- `indexed_candidate_ids(user, indexes)` uses indexes and set intersection.
- `compatibility_score(user, event)` calculates the score.
- `recommend_top_k(user, events, k)` uses a heap to keep top recommendations.
- `build_recommendation_graph(user, recommendations)` builds an adjacency-list graph.
- `demo_data()` creates sample data.
- `run_demo()` prints recommendations, rejected events, index info, and graph info.

## `test_social_battery_recommender.py`

This file tests the Python algorithm.

The tests check that:

- recommendations respect hard constraints,
- recommendations are sorted by score,
- the top-k limit is enforced,
- hash indexes find expected candidates,
- the recommendation graph contains interest-event edges.

These tests are useful because they prove that the core algorithm behaves correctly.

## `social_battery_event_recommender_capstone.ipynb`

This is the original notebook/write-up version. It is useful for development and explanation, but the main demo is the browser app in `index.html` and the clean algorithm version is `social_battery_recommender.py`.

## How frontend and backend communicate

This project is mainly a **frontend-only browser demo**. There is no Flask backend in the uploaded version. The browser JavaScript directly handles:

- user input,
- event loading,
- filtering,
- scoring,
- map rendering,
- route requests,
- Overpass/OSRM/Nominatim requests.

The browser communicates with external services when available:

- `munich_events.json` for local event import,
- Nominatim for typed location lookup,
- Overpass/OpenStreetMap for nearby places and road graphs,
- OSRM for walking route geometry,
- Leaflet/OpenStreetMap tiles for the map.

If external services fail, the project uses fallback events/routes/graphs where possible.

---

# 10. Step-by-Step Program Flow

## Step 1: User opens the project

The user opens `index.html` in the browser. For the best demo, the project should be served from localhost:

```bash
python3 -m http.server 8000
```

Then the user opens:

```text
http://localhost:8000/index.html
```

At the end of the script, the code runs:

```js
update();
importMoreEvents(true);
```

So the app immediately renders the UI and silently tries to import more events.

## Step 2: User inputs preferences

The user changes preferences in the control panel:

- social battery,
- budget,
- radius,
- search text,
- time,
- mood,
- group size,
- interests,
- location.

Input and select elements call `update()` automatically:

```js
document.querySelectorAll("input, select").forEach(input => input.addEventListener("input", update));
```

Group and interest buttons also call `update()` when clicked.

## Step 3: Events are loaded

There are three event sources:

1. Built-in events inside `index.html`.
2. Imported events from `munich_events.json` using `importMoreEvents()`.
3. Nearby places from Overpass/OpenStreetMap using `loadNearbyEvents()`, with generated fallback events if live lookup fails.

All events are merged into the `events` array.

## Step 4: Events are filtered by search

`recommend(user)` first calls:

```js
filterEventsBySearch(events, user.searchQuery)
```

If the user searches `free art`, the event must contain both terms in its searchable text.

## Step 5: Hash indexes are built

The app builds indexes with:

```js
const indexes = buildIndexes(searchedEvents);
```

The indexes help jump to matching events by time, group, and tag.

## Step 6: Candidate events are selected

`indexedCandidates(user, indexes)` uses set intersection:

- selected time bucket,
- selected group bucket,
- selected interest/tag bucket.

This creates a smaller candidate pool before scoring.

## Step 7: Hard constraints reject invalid events

`reasons(user, event)` checks every possible rejection reason. Invalid events are shown in the “Filtered Out By Hard Constraints” section so the user can understand why they were removed.

## Step 8: Scores are calculated

For each valid candidate, `score(user, event)` calculates the compatibility score. It uses interests, mood, energy/social battery, budget, distance, feedback, and low-battery calm bonus.

## Step 9: Top recommendations are selected

The app keeps the best recommendations using a heap:

```js
pushTopK(heap, { event, scoring: score(user, event) }, k);
```

Then it sorts the top results for display.

## Step 10: Recommendations are shown

`update()` stores the result in:

```js
state.lastResult = result;
```

Then it renders:

- map markers,
- nearby list,
- rejection section,
- event gallery,
- DSA panels,
- recommendation graph,
- Munich atlas summary,
- route graph info.

## Step 11: User chooses an event

When the user clicks an event card or marker, `selectEvent(eventId)` starts the route process. It resets previous route/Dijkstra state and calculates a route from the current location to that selected event.

## Step 12: A* route is calculated/drawn

The app first tries OSRM walking route geometry. If that fails, it builds an OpenStreetMap road graph and runs A* with `runAStarOnGraph()`.

The final route is stored in `state.routePoints`, and `renderMap()` draws it as a polyline.

## Step 13: Map shows route nodes

`renderRouteGraphNodes()` adds graph nodes and 500-meter checkpoint labels. This visually connects the map route to graph theory.

## Step 14: User clicks another point and runs Dijkstra search

The user clicks any point on the map. `selectDijkstraPoint()` stores the point. Then the user presses the “Dijkstra 5 min search” button. `runNearbyDijkstraSearch()` builds/fetches a road graph and calls `dijkstraReachable()`.

## Step 15: Program shows reachable events within 5 minutes

Reachable events are filtered from the Dijkstra result and displayed on the map and in the nearby list. The map shows the reachable road network as an irregular spider-web shape.

---

# 11. Why We Chose This Approach

## Why this is better than a simple list of events

A simple event list does not understand the user. It might show a loud club night to a tired user or an expensive concert to someone with a low budget. This project is better because it considers several personal and practical factors at the same time.

The recommendation is based on:

- what the user likes,
- how much energy the user has,
- what mood the user is in,
- how much money the user can spend,
- how far the user wants to travel,
- what time the user is free,
- whether the event has capacity,
- whether the group size feels comfortable.

This creates a more realistic recommendation.

## Why graph algorithms make the project stronger

Graph algorithms make the project more than a form-based recommender. Events exist in a city, and city movement happens through a road network. A map naturally becomes a graph:

- intersections are nodes,
- roads are edges,
- distances or walking times are weights.

By using A* and Dijkstra, the project shows that recommendations can be connected to real movement and reachability.

## Why A* and Dijkstra are both useful but for different tasks

A* and Dijkstra are not used randomly. They solve different problems:

- A* is used when the user selects one event and the destination is known.
- Dijkstra is used when the user clicks a point and wants every event reachable within five minutes.

This is an important capstone explanation because it shows algorithm selection. You are not just saying “we used graph algorithms.” You are saying **why each algorithm fits its task**.

## Why this fits a Data Structures and Algorithms capstone

This project fits a DSA capstone because it demonstrates many core course topics in one coherent app:

- arrays/lists for event collections,
- dictionaries/hash maps for indexes,
- sets for tag matching,
- heaps for top-k ranking,
- graphs for roads and recommendation relationships,
- A* for target routing,
- Dijkstra for reachable search,
- sorting for display ranking,
- trie for autocomplete,
- spatial hash for map indexing,
- Big-O analysis for every major step.

It is also visual. The professor can see the algorithms working on the map, not only read code in the terminal.

---

# 12. Complexity Analysis

This section explains the most important Big-O complexities.

## Event filtering

Let:

- `n` = number of events,
- `q` = number of search terms,
- `s` = average searchable text length.

`filterEventsBySearch()` checks each event against the search terms.

- Time: approximately `O(n * q * s)`
- Space: `O(n)` for the filtered result in the worst case

In simple presentation language: the app may scan all events once for text search.

## Building hash indexes

Let:

- `n` = number of events,
- `t` = average number of tags per event.

`buildIndexes()` inserts each event into time, group, id, and tag maps.

- Time: `O(n * t)`
- Space: `O(n * t)` because event ids are stored in tag buckets

## Candidate generation

`indexedCandidates()` uses set intersection between time, group, and interest buckets.

Let:

- `a` = size of time set,
- `b` = size of group set,
- `r` = size of interest union set.

The main cost is set union and intersection:

- Time: approximately `O(a + b + r)` depending on set sizes
- Space: `O(r)` for interest union and candidate sets

This is usually better than scoring every event because the candidate set is smaller than the full event list.

## Hard constraint checking

For each candidate, `reasons()` checks budget, time, capacity, group, and radius.

Let `c` be the number of candidates.

- Time: `O(c)`
- Space: `O(rj)` where `rj` is the number of rejected events stored for explanation

## Scoring

For each valid candidate, `score()` checks tag matches and calculates components.

Let:

- `c` = number of valid candidates,
- `t` = number of tags per event.

- Time: `O(c * t)`
- Space: `O(1)` per score, plus stored top-k items

## Sorting/ranking

The heap keeps only the top `k` recommendations.

- Time: `O(c log k)`
- Space: `O(k)`

Final sorting of the top k:

- Time: `O(k log k)`
- Space: `O(k)`

## A*

Let:

- `V` = graph nodes,
- `E` = graph edges.

Optimized A* with a priority queue:

- Time: `O((V + E) log V)`
- Space: `O(V + E)`

Current simplified JavaScript implementation uses set sorting/scanning to choose the next node, so it can be closer to:

- Time: `O(V^2 log V + E)` in the worst case
- Space: `O(V + E)`

For the demo, this is acceptable. For a bigger city-scale system, a real priority queue should be used.

## Dijkstra

Optimized Dijkstra with a priority queue:

- Time: `O((V + E) log V)`
- Space: `O(V + E)`

Current simplified JavaScript implementation sorts the unvisited set at each step, so the worst case can be higher:

- Time: about `O(V^2 log V + E)`
- Space: `O(V + E)`

For the 5-minute demo search, the graph is small enough. For a production system, a heap-based Dijkstra would be better.

## Map node search / snapping

In `fetchRoadGraph()`, snapping finds the nearest road node by scanning nodes.

Let `V` be the number of road nodes.

- Time: `O(V)` per snap
- Space: `O(1)` extra

If the project needed to scale to very large road graphs, this could be improved with a spatial index such as a k-d tree or grid index.

## Event search

Search suggestions use a trie.

Let:

- `m` = prefix length,
- `w` = number of stored words,
- `chars` = total characters in all words.

Building the trie:

- Time: `O(chars)`
- Space: `O(chars)`

Prefix lookup:

- Time: `O(m + results)`
- Space: `O(results)`

## Road graph building

When Overpass returns road geometry, the code loops through road ways and connects consecutive points.

Let:

- `V` = road geometry points,
- `E` = road segments.

- Time: `O(V + E)`
- Space: `O(V + E)`

---

# 13. Example Scenario

Imagine the user has low social battery and wants a calm event.

## User profile

The user selects:

- Social battery: `35`
- Mood: `calm`
- Interests: `books`, `calm`, `indoor`
- Budget: `10`
- Time: `evening`
- Group size: `small`
- Radius: `10 km`

## What the program does

First, the app loads events from the built-in list and `munich_events.json`. Then it builds indexes by time, group size, and tags.

The user selected evening and small group, so the app looks at:

- `byTime.get("evening")`
- `byGroup.get("small")`

Then it intersects those sets and checks interests such as `books` and `calm`.

Events that are over budget, full, wrong time, wrong group size, or outside the radius are rejected.

## Possible recommendation

A strong recommendation could be:

- `Lost Weekend Book Club`

Why?

- It costs only 5.
- It is in the evening.
- It has capacity.
- It is small-group.
- It has tags `books`, `calm`, and `indoor`.
- It has low energy, which matches low social battery.

So the score becomes high because it matches interests, mood, energy, budget, and group comfort.

## User clicks “Show recommended route”

The user clicks the event card or map marker. `selectEvent(eventId)` runs.

The app calculates a walking route from the current/selected location to the event. It first tries OSRM. If that fails, it builds an OSM road graph and uses A*.

The route is drawn on the map as a road-following line. Route nodes and 500-meter checkpoints appear.

## User clicks another point and runs Dijkstra

Now the user clicks a random location near the route or somewhere else on the map. `selectDijkstraPoint()` stores that point. Then the user presses the Dijkstra button.

`runNearbyDijkstraSearch()` builds a road graph around that clicked point and runs Dijkstra for 300 seconds. The map shows which road nodes and events are reachable within five minutes.

The final Dijkstra area is irregular because it follows the road network. The app may show one or more reachable events in the nearby list.

---

# 14. Limitations

## Data may be limited

The project uses a local event pack and generated/fallback events. This is good for a stable classroom demo, but it is not the same as a full live event platform with thousands of current events.

## Road graph may not perfectly match Google Maps

The road graph comes from OpenStreetMap/Overpass or OSRM. It may not always match Google Maps exactly. Different services can have different road data, walking permissions, or route choices.

## Event locations may need snapping

Event coordinates are points on the map, but graph algorithms need nodes. The project connects event points to nearest road nodes. If an event coordinate is far from the road network or inaccurate, snapping may be imperfect.

## API or local data limitations

The browser uses external services such as Overpass, Nominatim, OSRM, Leaflet tiles, and local `munich_events.json`. These can fail because of internet issues, rate limits, browser restrictions, or local server setup.

The project includes fallback logic, but fallback routes and generated events are less accurate than real live data.

## Map visualization limitations

The map tries to stay clean by hiding unnecessary markers when a route or Dijkstra search is active. This is good for readability, but it also means not every event is always visible. The user may need to press `Show All Events` to see the full event layer.

## Current graph algorithms are educational implementations

The current JavaScript A* and Dijkstra functions use simple sets and sorting/scanning to pick the next node. This makes the code easier to understand, but for very large graphs a priority queue would be more efficient.

## Public route service dependency

The selected route first tries OSRM. If OSRM is unavailable, the app uses its fallback A* route graph. This is practical for a demo, but a production app should use a stable routing backend or local routing engine.

---

# 15. Possible Future Improvements

## Real live event APIs

The project could connect to real event APIs such as Ticketmaster, Eventbrite, Meetup-style data, university events, museum calendars, or city event feeds. This would make the recommendations more current.

## More accurate walking, biking, and public transport times

Currently the Dijkstra reachable search uses a walking-speed estimate. A future version could support:

- walking,
- biking,
- public transport,
- wheelchair-accessible routes,
- weather-aware travel time,
- night-safe route preferences.

## Better road graph data

A future version could use a local OSM extract or a proper routing engine. This would reduce dependency on live Overpass requests and improve performance.

## User accounts

The app could allow users to create accounts, save preferences, and keep their history.

## Saving favorite events

The project already has Like/Dislike feedback in `state.feedback`. A future version could expand this into saved favorites, hidden events, and personalized learning.

## Better UI/UX

Possible UI improvements:

- clearer mobile layout,
- better route legend,
- step-by-step tutorial mode,
- improved marker clustering,
- better accessibility labels,
- smoother transitions.

## More advanced recommendation model

The current scoring model is rule-based and easy to explain. A future version could use machine learning, but this should only be added if it stays understandable. For a DSA capstone, the current approach is strong because the logic is transparent and connected to algorithms.

## Priority queue for A* and Dijkstra

The project could replace sorted set selection with a binary heap priority queue for A* and Dijkstra. This would make graph search more scalable.

## Better nearest-node search

Snapping currently scans road nodes. A future version could use:

- k-d tree,
- R-tree,
- grid/spatial hash,
- geohash index.

This would make snapping faster on large road graphs.

---

# Presentation Summary You Can Say

Here is a short explanation you can use in your presentation:

> “Our project is a Social Battery Event Recommender for Munich. The user enters mood, social battery, budget, time, group size, interests, radius, and location. The app first filters events using hard constraints like budget, time, capacity, group size, and distance. Then it scores valid events using interests, mood, energy compatibility, budget left, distance, feedback, and low-battery calm bonus. To make this efficient, we use hash maps for time/group/tag indexes, sets for interest matching, and a heap for top-k ranking. The map shows the best recommendations, and when the user selects an event, the app draws a walking route. The route is connected to A* because A* is useful when the destination is known. The user can also click any random point on the map and run a Dijkstra search to find events reachable within five minutes. Dijkstra expands through the road graph like a spider web, so the reachable area is irregular, not a perfect circle. This makes the project a strong DSA capstone because it combines recommendation, ranking, graphs, routing, and visualization.”

---

# Quick Function Map

Use this list when you study the code.

## Recommendation

- `update()` — reads the user inputs and refreshes everything.
- `recommend(user, k = 6)` — main browser recommendation function.
- `filterEventsBySearch()` — filters events by text search.
- `buildIndexes()` — builds hash-map indexes.
- `indexedCandidates()` — uses sets to find likely candidates.
- `reasons()` — applies hard constraints.
- `score()` — calculates recommendation score.
- `pushTopK()` — keeps best recommendations in a heap.
- `sortRecommendations()` — sorts final top recommendations.

## Python algorithm

- `normalize_profile()` — validates user input.
- `normalize_event()` — validates event input.
- `rejection_reasons()` — hard constraints.
- `build_hash_indexes()` — Python hash indexes.
- `indexed_candidate_ids()` — set intersection candidate search.
- `compatibility_score()` — score calculation.
- `recommend_top_k()` — heap-based top-k.
- `build_recommendation_graph()` — adjacency-list explanation graph.

## Map

- `initMap()` — creates Leaflet map and layers.
- `renderMap()` — draws markers, route, and Dijkstra visuals.
- `popupHtml()` — event popup.
- `toggleMapFullscreen()` — full-screen map.

## A* route

- `selectEvent()` — starts selected event route.
- `fetchAStarRoute()` — builds OSM road graph for fallback route.
- `runAStarOnGraph()` — A* graph search.
- `analyzeRouteGraph()` — route overlay analysis.
- `renderRouteGraphNodes()` — route nodes and 500m markers.

## Dijkstra search

- `selectDijkstraPoint()` — stores clicked point.
- `fetchRoadGraph()` — builds real road graph near clicked point.
- `buildNearbyRoadGraph()` — fallback graph.
- `dijkstraReachable()` — finds all nodes/events reachable within 5 minutes.
- `runNearbyDijkstraSearch()` — full Dijkstra workflow.
- `renderNearbySearch()` — draws reachable road web.

## Extra DSA features

- `buildTrie()` — search suggestion trie.
- `trieSuggestions()` — prefix suggestions.
- `spatialHash()` — map grid index.
- `renderGraph()` — user-interest-event graph visualization.
- `renderHashTables()` — visual hash index explanation.

---

# Final Notes for Confidence

The most important thing to explain is that the project is not only about recommending events. It is about choosing the right data structures and algorithms for the right tasks.

- Use **hash maps** because event lookup by category/time/tag should be fast.
- Use **sets** because interests and tags need overlap/intersection.
- Use a **heap** because the app only needs the top few recommendations.
- Use **A*** because selected event routing has a known destination.
- Use **Dijkstra** because reachable-area search has no single destination.
- Use a **graph** because roads and intersections naturally form nodes and edges.
- Use a **map visualization** because it makes the algorithms understandable and presentable.

If you can explain these points, you can present the project confidently.
