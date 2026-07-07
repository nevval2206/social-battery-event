# Social Battery Event Recommender: Complete Explanation Paper

## 1. Project Overview

The Social Battery Event Recommender is an interactive event recommendation project for people who want to find activities that fit their current mood, energy level, budget, time, interests, and comfort with group size.

Most event apps recommend events mainly by popularity, category, or location. This project solves a more personal problem: a user might like music or art, but still not want a loud crowded event when their social battery is low. The project therefore recommends events by combining normal event information with personal context.

The project has two main parts:

1. A browser demo in `index.html`.
2. A Python algorithm version in `social_battery_recommender.py`.

The browser demo is the main presentation interface. It includes:

- Recommendation controls.
- An interactive Leaflet map.
- Event markers.
- Route drawing.
- Route graph node visualization.
- Dijkstra / A* route analysis.
- Recommendation cards.
- Rejection reasons.
- DSA concept explanations.
- A recommendation graph.

The Python version is a clean backend-style implementation of the same core recommendation ideas:

- Normalize user and event data.
- Filter invalid events.
- Score valid events.
- Use a heap to keep top recommendations.
- Build hash indexes.
- Build a recommendation graph.

The goal of the project is not only to make recommendations, but also to demonstrate real data structures and algorithms in a way that can be explained clearly in a capstone presentation.

## 2. Project Structure

The project folder contains these important files.

### `index.html`

This is the main interactive demo.

It contains:

- HTML structure for the page.
- CSS styling for the user interface.
- JavaScript logic for recommendations, filtering, map rendering, route drawing, Dijkstra/A* route analysis, graph visualization, and UI updates.

This file is the most important file for the live presentation because it is what the user sees and interacts with.

### `munich_events.json`

This file contains an additional curated Munich event dataset.

The browser demo starts with built-in event data inside `index.html`, then tries to import `munich_events.json` when the project is served locally. This gives the app more event records without requiring a real API key.

Each event contains fields such as:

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

These fields are used for filtering, scoring, search, map markers, and route destinations.

### `social_battery_recommender.py`

This is the clean Python version of the recommendation algorithm.

It contains:

- `UserProfile`
- `Event`
- `Recommendation`
- normalization functions
- hard-constraint filtering
- hash-table index building
- set-based candidate generation
- compatibility scoring
- heap-based top-k recommendation
- recommendation graph building
- demo data and command-line output

The Python file is useful for explaining the algorithm without the complexity of the frontend.

### `test_social_battery_recommender.py`

This file contains unit tests for the Python version.

It checks:

- recommendations respect hard constraints
- recommendations are sorted by score
- top-k limit is enforced
- hash indexes find candidates
- the recommendation graph contains interest-to-event edges

This file proves that the core algorithm behaves correctly.

### `README(9).md`

This file is the project README. It gives a shorter overview of the project, how to run it, and what DSA points to present.

### `social_battery_event_recommender_capstone(3).ipynb`

This is the original notebook write-up. It contains the earlier explanation and notebook version of the project.

## 3. Main Program Flow

This section explains what happens from the moment the user opens the browser demo until recommendations and routes appear.

### Step 1: Browser Loads the Page

When the user opens `index.html`, the browser loads:

- the HTML structure
- CSS styles
- Leaflet CSS and JavaScript from a CDN
- the JavaScript code inside `index.html`

The page immediately displays:

- a hero section
- a map-first interface
- recommendation controls
- statistics cards
- DSA concept cards
- graph visualization area

### Step 2: Initial Constants Are Created

The JavaScript defines constants such as:

```javascript
const ENERGY_SCORE = { low: 25, medium: 55, high: 90 };
const GROUPS = ["solo", "small", "medium", "large"];
const INTERESTS = ["music", "art", "food", "books", "games", "film", "museum", "theatre", "outdoor", "indoor", "creative", "sports", "language", "photography"];
```

`ENERGY_SCORE` converts event energy labels into numeric values. This is needed because the user's social battery is a number from 0 to 100. For example:

- low energy event = 25
- medium energy event = 55
- high energy event = 90

This allows the app to compare user energy with event energy mathematically.

### Step 3: Built-In Events Are Loaded

The variable `events` is initialized as a list of event objects.

Each event object includes:

- event id
- name
- cost
- time
- capacity
- group size
- tags
- energy level
- latitude and longitude
- source

This is a list/array because the project needs to store many events and iterate over them for filtering and scoring.

### Step 4: Application State Is Created

The `state` object stores current app state:

```javascript
const state = {
  group: "small",
  interests: new Set(["music", "art", "food"]),
  location: DEFAULT_LOCATION,
  selectedEventId: null,
  routePoints: [],
  routeDistanceKm: null,
  routeAlgorithmPreference: "auto",
  routeAnalysis: null,
  map: null,
  eventLayer: null,
  routeLayer: null,
  routeNodeLayer: null
};
```

This object is important because the app changes interactively. When the user changes a slider, chooses a mood, clicks a route, or changes interests, the state changes and the UI updates.

### Step 5: Controls Are Rendered

The app renders buttons for:

- group size
- interests
- route algorithm choice

The interest buttons are created from the `INTERESTS` array. This means adding a new interest only requires updating that array and making sure events have matching tags.

### Step 6: Events Are Imported From JSON

At the end of the script, the app runs:

```javascript
update();
importMoreEvents(true);
```

`update()` renders the first version of the app.

`importMoreEvents(true)` tries to load `munich_events.json`. If the file loads successfully, those events are merged into the existing event list.

The app uses a `Map` in `mergeEvents()` to merge events by id. This prevents duplicate event records.

### Step 7: User Input Is Read

Every time the user changes an input, the `update()` function runs.

Inside `update()`, the current user profile is built from the controls:

- battery
- budget
- radius
- search query
- time
- mood
- group size
- selected interests

This user object is then passed into the recommendation algorithm.

### Step 8: Recommendations Are Calculated

The function `recommend(user)` performs the main recommendation flow:

1. Search filtering.
2. Build indexes.
3. Use indexed candidate generation.
4. Apply hard constraints.
5. Score valid events.
6. Push valid scored events into a heap.
7. Return ranked recommendations, rejected events, and statistics.

### Step 9: The Map Is Rendered

The function `renderMap(result, user)` draws:

- the user location
- radius circle
- landmark markers
- event markers
- selected route if one exists

The map uses Leaflet. The existing map structure is not replaced.

### Step 10: User Selects a Route

When the user clicks a route button or map marker, `selectEvent(eventId)` runs.

This function:

1. Finds the selected event.
2. Clears the old route.
3. Calls OSRM for a walking route.
4. Stores route points.
5. Stores route distance.
6. Falls back to a direct line if OSRM fails.
7. Calls `update()` so the map and route graph are redrawn.

### Step 11: Route Nodes and Algorithm Analysis Are Displayed

When a route exists, `renderRouteGraphNodes()` converts the route into graph nodes.

The app displays:

- small nodes along the route
- larger checkpoint nodes every 500 m
- route distance
- estimated graph nodes
- visited nodes
- algorithm used
- Dijkstra or A* explanation

### Step 12: UI Sections Update

After recommendations and map updates, the app updates:

- nearby list
- rejection panel
- event gallery
- concept explanation cards
- recommendation graph
- map summary cards
- route graph information

This means the whole page stays synchronized with the user's current inputs.

## 4. Recommendation System Logic

The recommender uses a sequence of steps instead of one single operation.

The main idea is:

1. Remove invalid events first.
2. Score only valid events.
3. Keep only the best recommendations.

This is important because an event should not be ranked highly if it is impossible for the user. For example, if the user has a budget of 10, an event costing 30 should be removed before scoring.

## 5. Event Filtering

Filtering happens in two main places:

- `filterEventsBySearch()`
- `reasons()`

### Search Filtering

`filterEventsBySearch(items, query)` checks whether the search terms appear in the event text.

The event text includes:

- event name
- time
- group
- energy
- source
- free/paid status
- tags

If the user searches `museum`, events with museum in their tags or name can match.

If the search query has multiple words, every word must appear.

Time complexity:

- Let `n` be the number of events.
- Let `q` be the number of search terms.
- Let `s` be the average searchable text size.
- Complexity is approximately `O(n * q * s)`.

For this project, the dataset is small, so this is acceptable.

### Hard Constraint Filtering

The function `reasons(user, event)` checks:

- event cost vs user budget
- event time vs selected time
- capacity availability
- event group size vs preferred group
- distance vs selected radius

If any of these checks fail, the event is rejected.

Example:

```javascript
if (event.cost > user.budget) found.push("over budget");
if (event.time !== user.time) found.push("wrong time");
if (!event.capacity) found.push("full capacity");
if (event.group !== user.group) found.push("group-size mismatch");
```

Why filter first?

Filtering first avoids wasting scoring time on events the user cannot or should not attend.

Time complexity:

- Each event is checked once.
- Each check is constant time.
- Filtering is `O(n)`.

Space complexity:

- Rejected events are stored in a list.
- Worst case `O(n)` if every event is rejected.

## 6. Interest Matching

Interests are selected by the user from buttons.

The selected interests are stored as a JavaScript `Set`:

```javascript
interests: new Set(["music", "art", "food"])
```

Each event has a `tags` array.

The function `score(user, event)` computes matching tags:

```javascript
const matches = event.tags.filter(tag => user.interests.has(tag));
```

This uses set membership. Checking if a tag exists in a set is average `O(1)`.

Why use a set?

Because selected interests are a group of unique values. A set avoids duplicates and makes membership checks fast.

Why not use nested loops?

Nested loops would compare every user interest with every event tag manually. That works, but it is less clean and less efficient.

Time complexity:

- If an event has `t` tags, matching is `O(t)`.
- For `n` events, interest matching is `O(n * t)`.

## 7. Scoring Algorithm

The scoring function is `score(user, event)`.

It calculates a compatibility score using:

- interest matches
- mood match
- energy fit
- budget compatibility
- distance
- user feedback
- low-battery calm bonus

### Score Components

The code builds a `components` object:

```javascript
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

### Interest Points

Each matching interest gives points.

If the user selected `music`, `art`, and `food`, and an event has `art`, then it receives interest points.

### Mood Points

If the selected mood appears in event tags, the event gets mood points.

For example:

- mood = calm
- event tags include calm
- event receives mood points

### Energy Points

Energy points compare user battery with event energy.

Example:

- user battery = 40
- low energy event = 25
- distance = 15
- the smaller the distance, the better the fit

This helps avoid recommending high-energy events when the user has low social battery.

### Budget Points

Cheaper events leave more budget remaining, so they score better.

### Distance Points

Events closer to the user's selected location score better.

### Feedback Points

The user can click Like or Dislike.

This adjusts the score:

- Like adds positive feedback.
- Dislike subtracts points.

### Low-Battery Calm Bonus

If the user has a low battery and the event is calm, the event gets a bonus.

This matches the project idea very well because low-energy users may prefer calm events.

### Normalizing to Percentage

The raw score could theoretically become too high because several components are added. The current code clamps the result:

```javascript
const total = Math.max(0, Math.min(100, Math.round(rawTotal)));
```

This guarantees:

- minimum score = 0
- maximum score = 100
- score is an integer

Why show a percentage?

Percentages are easier for users to understand than raw points. A user immediately understands that 82% is a strong match. A raw number like 82.37 or 107.9 is confusing.

Time complexity:

- Scoring one event is `O(t)` because it checks tags.
- Scoring all valid events is `O(v * t)`, where `v` is valid events.

Space complexity:

- Each recommendation stores a small components object.
- Total space is `O(v)` for scored valid events.

## 8. Top Recommendations With Heap

After scoring, the app needs the best recommendations.

The code uses a heap-like priority queue using:

- `pushTopK()`
- `bubbleUp()`
- `bubbleDown()`
- `sortRecommendations()`

The heap keeps only the best `k` recommendations.

### Why Use a Heap?

If we only need the top 6 recommendations, we do not need to fully sort every event every time.

With a heap:

- Insert into heap: `O(log k)`
- Keep heap size limited to `k`
- Process all candidates: `O(v log k)`

Since `k` is small, this is efficient.

### Why Not Sort Everything?

Sorting everything would be `O(v log v)`.

For a small dataset, sorting is fine, but for a DSA capstone, heap-based top-k is a stronger demonstration of choosing the right data structure.

### Why Not Manually Search for the Best Event Repeatedly?

Repeated max search would repeatedly scan the list. That is less efficient and less elegant than using a priority queue.

## 9. Hash Maps / Dictionaries / Maps

The project uses dictionaries/maps in both JavaScript and Python.

### JavaScript Maps

The browser demo builds indexes:

```javascript
const byId = new Map();
const byTime = new Map();
const byGroup = new Map();
const byTag = new Map();
```

These indexes map:

- time -> matching events
- group size -> matching events
- tag -> matching events
- event id -> event record

Important: In the interface we describe these as matching events, not just ids, because the purpose is to find event records.

### Why Use Maps?

Maps allow fast lookup.

Instead of scanning every event to find evening events, the app can jump to the evening bucket.

### Python Dictionaries

The Python file uses dictionaries for:

- raw input data
- index buckets
- graph adjacency list
- score components
- rejected reasons

### Complexity

Average lookup in a hash map is `O(1)`.

Building indexes is `O(n * t)` because every event is inserted by time, group, and each tag.

Space complexity is also `O(n * t)` because events appear in multiple index buckets.

## 10. Lists / Arrays

Lists/arrays are used throughout the project.

Examples:

- `events`
- `LANDMARKS`
- route points
- recommendation arrays
- rejected event arrays
- tag arrays
- graph node arrays

Why use lists?

Lists are simple and natural when order matters or when we need to iterate through all items.

For example, event records are stored in a list because the app often needs to loop through all events to render markers or calculate statistics.

Why not use only maps?

Maps are good for lookup, but lists are better for iteration and rendering ordered collections.

## 11. Graphs and Adjacency Lists

The project uses graphs in two ways.

### Recommendation Explanation Graph

The visible Recommendation Graph shows:

```text
User profile -> selected interests -> recommended events
```

This is an unweighted explanation graph.

It does not represent roads. It represents relationships:

- user selected an interest
- event has that interest tag
- therefore there is an edge between interest and event

Why use this graph?

It helps explain why an event was recommended.

Why unweighted?

The graph is only for explanation. The score is already shown separately as a percentage, so edge weights would make the diagram harder to understand.

### Route Graph

The route graph is built from the selected map route.

The function `buildRouteGraph(routePoints)` creates:

- nodes
- adjacency list
- weighted edges between neighboring route nodes

Nodes come from:

- OSRM route geometry points
- additional 100 m samples

Edges connect neighboring nodes along the route.

Each edge weight is the distance between two nodes.

This structure is used by:

- Dijkstra
- A*

## 12. Map and Routing

The map uses Leaflet.

Leaflet is a JavaScript map library that supports:

- panning
- zooming
- markers
- popups
- tile layers
- scale controls
- polylines

The map is initialized in `initMap()`.

### Tile Layer

The app uses CARTO dark map tiles:

```javascript
L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png")
```

This creates the black map appearance.

### Markers

The app adds:

- user marker
- landmark markers
- event markers

Recommended events use a larger green marker. Selected events use a highlighted marker.

### Scale Control

The map includes:

```javascript
L.control.scale({
  metric: true,
  imperial: false,
  position: "bottomleft"
}).addTo(state.map);
```

This is similar to Google Maps scale behavior. When the user zooms in or out, Leaflet updates the visible scale automatically.

The scale helps users understand real-world distance on the map.

### Route Drawing

When the user selects an event, `selectEvent(eventId)` runs.

It calls OSRM:

```javascript
https://router.project-osrm.org/route/v1/foot/start;target
```

OSRM returns walking route geometry.

The app stores:

- route points
- route distance
- route mode

Then `renderMap()` draws the route using two polylines:

- a dark wider line underneath
- a green line on top

This makes the route easier to see.

### Fallback Route

If OSRM fails, the app uses a direct line from start to target.

This keeps the demo working even if the routing service is unavailable.

## 13. Route Nodes

The project displays route nodes over the existing route.

Important: these nodes do not replace the map route.

They are an educational overlay used to explain graph algorithms.

### How Nodes Are Created

`buildRouteGraph(routePoints)` creates nodes from:

1. Actual route geometry points from OSRM.
2. Extra sampled points approximately every 100 m.

This means:

- straight simple areas may have fewer geometry nodes
- curved or detailed road areas may have more geometry nodes
- every route still gets regular 100 m educational samples

### Checkpoint Nodes

The app also displays larger checkpoints every 500 m.

Examples:

- 500 m
- 1.0 km
- 1.5 km

These make it easier to explain distance along the route.

## 14. Dijkstra's Algorithm

Dijkstra is used for route graph analysis, especially short routes.

### Where It Is Used

In the browser code:

- `runDijkstraOnRouteGraph(graph)`
- selected through `pickRouteAlgorithm()`
- displayed in the route graph panel

### How It Works

Dijkstra finds the shortest path in a weighted graph with non-negative edge weights.

In this project:

- nodes are route points
- edges are distances between neighboring route points
- all weights are positive distances

Step by step:

1. Set the start node distance to 0.
2. Set every other node distance to infinity.
3. Put all nodes in an unvisited set.
4. Pick the unvisited node with the smallest known distance.
5. Update distances to its neighbors.
6. Repeat until the target is reached.
7. Reconstruct the path using the previous-node map.

### Why Dijkstra for Short Routes?

For short routes, the graph has fewer nodes. Dijkstra is exact and easy to explain. It checks cumulative distance carefully and guarantees the shortest path on the route graph.

### Complexity

In this implementation, selecting the smallest unvisited node uses sorting:

```javascript
const currentId = [...unvisited].sort((a, b) => distances.get(a) - distances.get(b))[0];
```

This is not the most optimized Dijkstra version, but it is simpler for a student project.

If `V` is nodes and `E` is edges:

- simple implementation can be about `O(V^2 log V)` because of repeated sorting
- with a priority queue, Dijkstra can be `O((V + E) log V)`

For this project, route graphs are small enough that the simple implementation is acceptable and easier to explain.

Space complexity:

- distances map: `O(V)`
- previous map: `O(V)`
- unvisited set: `O(V)`
- adjacency list: `O(V + E)`

## 15. A* Algorithm

A* is used for longer route graph analysis.

### Where It Is Used

In the browser code:

- `runAStarOnRouteGraph(graph)`
- selected through `pickRouteAlgorithm()`
- displayed in the route graph panel

### How It Works

A* is similar to Dijkstra but adds a heuristic.

It uses:

- `g`: distance from start to current node
- `h`: estimated distance from current node to target
- `f = g + h`

The heuristic used here is straight-line distance to the target.

Step by step:

1. Start at the first route node.
2. Calculate `f = g + h`.
3. Pick the open node with the smallest `f`.
4. Update neighboring nodes.
5. Continue until target is reached.
6. Reconstruct the path.

### Why A* for Longer Routes?

Longer routes have more nodes. A* uses the target direction to focus the search instead of expanding evenly everywhere.

This makes it a better explanation for longer paths because it shows how a heuristic can guide graph search.

### Complexity

Worst-case A* can still be similar to Dijkstra.

With a good heuristic, it usually explores fewer nodes.

For this implementation:

- open set selection uses sorting
- complexity is acceptable for small route graphs

Space complexity:

- open set: `O(V)`
- closed set: `O(V)`
- previous map: `O(V)`
- g map: `O(V)`
- f map: `O(V)`
- adjacency list: `O(V + E)`

## 16. Why Not BFS or DFS for Routing?

BFS and DFS are not the right main route algorithms here.

### Why Not BFS?

BFS works well when all edges have equal cost.

But walking route segments have different distances. One road segment might be 20 m, another might be 150 m. BFS would treat them as equal steps, which is not accurate for shortest walking distance.

### Why Not DFS?

DFS explores deeply and does not guarantee shortest paths in weighted graphs.

For route finding, shortest path matters, so DFS is not suitable.

### Why Dijkstra and A* Are Better

Dijkstra handles weighted distances exactly.

A* handles weighted distances while also using a heuristic to focus toward the destination.

That matches route analysis much better.

## 17. Frontend / Interface Explanation

The user sees several sections.

### Hero Section

Introduces the project.

### Map and Controls

The main area shows:

- Munich map
- recommendation controls
- route graph overlay panel
- nearby list

The map is intentionally kept as the central visual because routing is part of the project.

### Recommendation Controls

The user can change:

- search text
- social battery
- budget
- search radius
- manual location
- available time
- mood
- group size
- interests

Changing these controls triggers `update()`.

### Recommendation Statistics

The top metric cards show:

- indexed candidates
- search matches
- valid events
- filtered out
- heap ranking complexity

These help connect the UI to the algorithm.

### Route Graph Overlay Panel

This panel explains:

- route distance
- graph nodes
- checkpoint nodes
- algorithm used
- visited nodes
- why Dijkstra or A* was used

The user can choose:

- auto
- Dijkstra
- A*

### Recommended Events

Recommendation cards show:

- event name
- rank
- percentage score
- score bar
- tags
- reasons
- score component breakdown
- like/dislike buttons

### Rejected Events

The rejection panel shows events removed by hard constraints.

This is important because it proves filtering happens before scoring.

### Concepts Used in This Project

This section explains only important project concepts:

- dictionaries/maps
- sets
- heap/priority queue
- normalized scoring
- route graph nodes
- Dijkstra and A*

The explanations should stay because they directly support the presentation.

### Recommendation Graph

This graph shows:

```text
User profile -> selected interests -> recommended events
```

It is an unweighted explanation graph.

It should stay because it helps the professor see how interests connect to recommendations.

## 18. What Explanations Should Stay or Be Removed

### Should Stay

Keep explanations that directly connect to final features:

- filtering
- scoring
- heap top-k
- hash maps / indexes
- sets
- route graph nodes
- Dijkstra and A*
- recommendation graph
- map scale
- score percentage

### Should Be Removed or Avoided

Avoid showing too many unrelated panels at once.

Unnecessary explanations include:

- old BFS discovery panels
- old Trie demo panels
- old spatial hash demo panels
- old BST demo panels
- long unrelated visual experiments

Those make the interface confusing because they are not central to the final explanation.

## 19. Backend / Core Logic

The Python file gives the clean algorithm version.

### Dataclasses

`UserProfile` stores:

- user id
- mood
- social battery
- budget
- available time
- interests
- preferred group size

`Event` stores:

- event id
- name
- cost
- time
- capacity
- group size
- tags
- energy level

`Recommendation` stores:

- event
- score
- score components
- explanation

Dataclasses make the code more readable than raw dictionaries because fields are named and structured.

### Normalization

`normalize_profile(raw)` converts raw dictionary input into a `UserProfile`.

It also validates social battery:

```python
if not 0 <= social_battery <= 100:
    raise ValueError("social_battery must be between 0 and 100")
```

`normalize_event(raw)` converts event dictionaries into `Event` objects.

### Filtering

`rejection_reasons(user, event)` checks:

- over budget
- wrong time
- full capacity
- group-size mismatch

### Hash Indexes

`build_hash_indexes(events)` creates:

- `by_time`
- `by_group_size`
- `by_tag`

`indexed_candidate_ids(user, indexes)` uses set intersection to find likely candidates.

### Scoring

`compatibility_score(user, event)` calculates:

- interest points
- mood points
- energy points
- budget points
- calm bonus

It returns a `Recommendation`.

### Heap Top-K

`recommend_top_k(user, events, k)` uses:

- `heappush`
- `heappushpop`

This keeps the top `k` recommendations.

### Recommendation Graph

`build_recommendation_graph(user, recommendations)` creates an adjacency list:

```text
user -> interest nodes -> event nodes
```

This mirrors the visible graph in the frontend.

## 20. Data Movement Through the Project

Data moves like this:

1. User changes controls.
2. `update()` reads the controls into a user object.
3. `recommend(user)` receives the user object.
4. Events are filtered by search.
5. Indexes are built.
6. Candidate events are selected.
7. Hard constraints reject invalid events.
8. Valid events are scored.
9. Heap keeps top recommendations.
10. UI renders cards, map markers, stats, and graphs.
11. User clicks a route.
12. OSRM returns route geometry.
13. Route graph nodes are built.
14. Dijkstra or A* analyzes the graph.
15. Route panel updates with algorithm explanation.

## 21. Complexity Analysis

Let:

- `n` = number of events
- `t` = average number of tags per event
- `c` = number of candidate events
- `k` = number of recommendations kept
- `V` = route graph nodes
- `E` = route graph edges

### Search Filtering

Search filtering checks event text.

Time complexity:

```text
O(n * query_terms * text_size)
```

For presentation, it is acceptable to simplify this as:

```text
O(n)
```

because each event is checked once.

### Building Hash Indexes

Each event is inserted by:

- time
- group
- each tag

Time complexity:

```text
O(n * t)
```

Space complexity:

```text
O(n * t)
```

### Candidate Set Intersection

The app intersects matching sets for time, group, and interests.

Time complexity:

```text
O(size of smaller sets)
```

In general explanation:

```text
O(c)
```

### Hard Filtering

Each candidate is checked once.

Time complexity:

```text
O(c)
```

### Scoring

Each valid event checks its tags.

Time complexity:

```text
O(c * t)
```

### Heap Top-K

Each valid event may be pushed into a heap of size `k`.

Time complexity:

```text
O(c log k)
```

Space complexity:

```text
O(k)
```

### Recommendation Graph

The graph connects:

- user to interests
- interests to recommended events

Time complexity:

```text
O(i + r * t)
```

Where:

- `i` = selected interests
- `r` = recommendations shown

### Route Graph Building

Route graph nodes come from route geometry plus 100 m samples.

Time complexity:

```text
O(V)
```

Space complexity:

```text
O(V + E)
```

### Dijkstra

Current simple implementation:

```text
O(V^2 log V) approximately because it sorts unvisited nodes repeatedly
```

With priority queue:

```text
O((V + E) log V)
```

Space:

```text
O(V + E)
```

### A*

Worst case:

```text
similar to Dijkstra
```

With a good heuristic, it usually visits fewer nodes.

Space:

```text
O(V + E)
```

### Why These Complexities Are Acceptable

The project dataset is small enough for the browser.

The algorithms are appropriate because:

- filtering is linear
- scoring is linear over valid events
- heap keeps top-k efficient
- route graphs are small
- Dijkstra/A* are used only after the user selects a route

## 22. What We Actually Used From Data Structures and Algorithms

This section includes only concepts that are actually part of the final project.

### Lists / Arrays

Used for:

- event collections
- route point sequences
- recommendation lists
- rejected events
- landmark lists
- tags

### Dictionaries / Hash Maps / JavaScript Maps

Used for:

- event records
- user profile records
- indexes by time, group, and tag
- route graph distances
- previous-node maps
- score components

### Sets

Used for:

- selected interests
- candidate event sets
- visited/unvisited route nodes
- open/closed sets in A*

### Heap / Priority Queue

Used for:

- top-k recommendation selection

### Graphs / Adjacency Lists

Used for:

- recommendation explanation graph
- route graph for Dijkstra/A*

### Filtering Algorithm

Used for:

- budget
- time
- capacity
- group size
- radius
- search text

### Scoring Algorithm

Used for:

- personalized match percentage

### Dijkstra

Used for:

- short route graph analysis

### A*

Used for:

- longer route graph analysis

### Scale / Distance Calculation

Used for:

- Leaflet scale control
- route distance
- radius filtering
- route graph edge weights

## 23. Possible Professor Questions and Answers

### Question 1: What problem does your project solve?

It solves the problem of event overload. Instead of recommending events only by category or popularity, it considers the user's social battery, mood, budget, available time, interests, group-size comfort, and location.

### Question 2: Why do you filter before scoring?

Invalid events should not be ranked. If an event is over budget, at the wrong time, full, or outside the radius, it should be removed before compatibility scoring.

### Question 3: Why use a heap?

The app only needs the top few recommendations. A heap keeps the best `k` events efficiently without sorting every valid event from scratch.

### Question 4: Why are scores shown as percentages?

Percentages are easier for users to understand. The raw score can include many components, but the final display should always be clean, rounded, and between 0 and 100.

### Question 5: How do you calculate score?

The score combines interest matches, mood match, social battery fit, budget compatibility, distance, feedback, and low-battery calm bonus. Then it is clamped and rounded to a percentage.

### Question 6: What data structure stores user interests?

The selected interests are stored as a set. This makes checking whether an event tag matches a selected interest fast and clean.

### Question 7: Why use hash maps or dictionaries?

They let us store named event/user fields and build indexes such as time -> matching events or tag -> matching events. This is faster and clearer than scanning unrelated records every time.

### Question 8: What does the recommendation graph show?

It shows an unweighted relationship graph: user profile -> selected interests -> recommended events. It explains why an event is connected to the user.

### Question 9: Is the recommendation graph the same as the route graph?

No. The recommendation graph explains interest relationships. The route graph represents physical path nodes along a selected map route.

### Question 10: How does the map route work?

The app uses Leaflet for the map and OSRM for walking route geometry. If OSRM fails, the app falls back to a direct line.

### Question 11: Why do you show nodes on the path?

The nodes turn the route into a graph visualization. They help explain how graph algorithms can analyze a path from start to target.

### Question 12: Why are there more nodes in some areas?

The route uses OSRM geometry points plus 100 m samples. Areas with more turns or detailed route geometry naturally create denser nodes.

### Question 13: Why use Dijkstra for short routes?

Short routes have fewer nodes, so Dijkstra is easy to explain and gives exact shortest-path analysis using cumulative distance.

### Question 14: Why use A* for longer routes?

A* uses a heuristic, straight-line distance to the target, to focus the search toward the destination. This is better for larger route graphs.

### Question 15: Why not BFS?

BFS assumes every edge has equal cost. Route edges have different distances, so BFS is not the right choice for shortest walking distance.

### Question 16: Why not DFS?

DFS does not guarantee the shortest path. It explores deeply and is not suitable for shortest route analysis.

### Question 17: What is the complexity of filtering?

Filtering is linear, approximately `O(n)` or `O(c)` depending on whether we discuss all events or candidate events.

### Question 18: What is the complexity of heap ranking?

Heap ranking is `O(c log k)`, where `c` is candidate events and `k` is the number of recommendations kept.

### Question 19: What happens if no event matches?

The UI shows no recommendations and suggests changing filters such as budget, radius, time, or search text.

### Question 20: What would you improve in the future?

Possible improvements include using real Ticketmaster/Eventbrite APIs, saving user preferences, using a real backend database, improving score weights with user testing, and optimizing Dijkstra with a priority queue.

## 24. Presentation Strategy

A strong presentation order would be:

1. Explain the problem: too many events, not enough personal context.
2. Show the input form and explain user profile fields.
3. Explain event records and tags.
4. Explain filtering first.
5. Explain scoring and percentage.
6. Explain heap top-k.
7. Show the map and route.
8. Show route nodes.
9. Explain Dijkstra vs A*.
10. Show the recommendation graph.
11. End with complexity and why the chosen DSA concepts fit the problem.

## 25. Short Summary

The Social Battery Event Recommender is a personalized event recommendation system. It combines user context with event data, filters invalid events, scores valid events, keeps the top recommendations with a heap, displays results on an interactive map, and visualizes route graph analysis with Dijkstra and A*.

The most important DSA ideas are:

- lists for event collections
- dictionaries/maps for records and indexes
- sets for interest matching
- heap for top-k ranking
- graph adjacency lists for recommendation and route graphs
- Dijkstra for exact short route analysis
- A* for heuristic long route analysis

This makes the project practical, interactive, and strongly connected to Data Structures and Algorithms.
