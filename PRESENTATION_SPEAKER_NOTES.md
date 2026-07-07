 # Social Battery Event Recommender — 10–15 Minute Presentation Speaker Notes

**Project:** Social Battery Event Recommender  
**Presentation length:** around 12–14 minutes  
**Presenters:** 2 people  
**Goal:** Explain the project clearly, show that we understand the algorithms and data structures, and connect the demo to Data Structures and Algorithms.

---

## Equal Presentation Split

This script is designed so both presenters have almost the same speaking weight.

- **Presenter 1:** Introduction, problem, recommendation system, data structures, scoring, filtering.  
  **Estimated time:** 6–7 minutes.
- **Presenter 2:** Map, A* route, Dijkstra reachable-area search, visualization, complexity, limitations, future work, conclusion.  
  **Estimated time:** 6–7 minutes.

**Tip:** Do not memorize every word perfectly. Use this as speaker notes. Try to understand the idea behind every paragraph, then explain it naturally.

---

# Presenter 1 Notes

## 1. Opening and Project Overview

**Time:** 1 minute

**What to say:**

Hello everyone. Today we are presenting our Data Structures and Algorithms capstone project, called **Social Battery Event Recommender**.

The main idea of this project is simple: sometimes people want to go out, but they do not always want the same type of event. A person with high energy may want a concert, party, or social meetup. But a person with low social battery may prefer a calm event, like a book club, museum visit, quiet walk, or small creative activity.

So our project recommends events based not only on the event category, but also on the user’s **mood**, **social battery**, **interests**, **budget**, **time**, **group-size preference**, **capacity**, and **distance**.

The user can open the web app, choose their preferences, see ranked recommendations, view events on a Munich map, and then calculate routes or nearby reachable events using graph algorithms.

**Important point to emphasize:**

This is not only a normal event list. It is a recommendation system combined with map visualization and graph algorithms.

---

## 2. Problem the Project Solves

**Time:** 1 minute

**What to say:**

The problem we wanted to solve is that normal event platforms often show too many options. They usually show a list of events, but the user still has to decide manually which one fits their current situation.

For example, if a student is tired, has only 10 euros, wants something calm, and prefers a small group, a random list of concerts and parties is not useful. The system should understand the constraints first and then rank the best matches.

Our project solves this by using two steps:

First, it removes events that do not match hard constraints. For example, if an event is over budget, at the wrong time, full, or the wrong group size, it can be rejected.

Second, for the remaining valid events, it calculates a compatibility score. This score helps us rank the events and show the best recommendations first.

So the project answers this question: **Which event fits this user best right now?**

---

## 3. Main User Inputs

**Time:** 1 minute

**What to say:**

The user gives several inputs through the interface.

The most important input is the **social battery slider**, from 0 to 100. A low number means the user wants something calm and low-energy. A high number means the user may enjoy something more social or active.

The user also chooses a **mood**, such as calm, creative, social, focused, or similar. The mood helps the system understand the emotional state of the user.

The user chooses **interests**, for example music, art, food, books, games, film, museum, theatre, outdoor, indoor, creative, and others.

The user also sets practical constraints like **budget**, **time**, **radius**, and **group size**. These constraints are important because a good recommendation must not only be interesting, but also possible.

In the code, the Python version represents these inputs with the `UserProfile` dataclass in `social_battery_recommender.py`. In the browser version, the same idea is handled inside `index.html` using the global `state` object and the `recommend()` function.

---

## 4. Event Data and Event Objects

**Time:** 1 minute

**What to say:**

Each event has information such as an id, name, cost, time, capacity, group size, tags, energy level, latitude, longitude, and source.

For example, the `munich_events.json` file contains events such as museum evenings, book clubs, food hangouts, parks, concerts, gallery crawls, and other Munich-based activities.

In the Python version, events are represented with the `Event` dataclass. It stores fields like `event_id`, `name`, `cost`, `time`, `capacity_available`, `group_size`, `tags`, and `energy_level`.

In the browser version, events are JavaScript objects. The imported events from `munich_events.json` are loaded by the function `importMoreEvents()`. The app can also load nearby places using Overpass in `loadNearbyEvents()`, and if that fails, it generates fallback events using `fallbackEventsNear()`.

This is important because the recommender needs structured data. Without clean event objects, filtering and scoring would be messy and unreliable.

---

## 5. Filtering System

**Time:** 1 minute

**What to say:**

Before scoring events, the project checks if each event is valid for the user.

In the Python file, this is done by the functions `rejection_reasons()` and `is_valid_event()`.

`rejection_reasons()` checks if the event is over budget, at the wrong time, full, or the wrong group size. If any of these problems exist, the function returns reasons explaining why the event is rejected.

In the browser version, a similar job is done by the `reasons()` function inside `index.html`.

This is an important design choice. We separate **hard constraints** from **soft scoring**.

A hard constraint means the event is not possible or not suitable at all. For example, if the user has a budget of 10 euros and the event costs 25 euros, it should not be recommended.

Soft scoring is different. For example, one event may match two interests and another event may match only one interest. Both may still be valid, but one gets a higher score.

This makes the recommendation system more logical and easier to explain.

---

## 6. Scoring System

**Time:** 1.5 minutes

**What to say:**

After filtering, the project calculates a compatibility score for each valid event.

In the Python version, this is done by the `compatibility_score()` function. In the browser version, this is done by the `score()` function.

The score is based on several parts.

First, the system checks **interest matches**. If the user likes books and the event has the tag `books`, then the event gets points. This is calculated using set intersection.

Second, the system checks the **mood**. If the user’s mood appears in the event tags, the event gets extra points.

Third, it checks **energy fit**. The project has an `ENERGY_SCORE` mapping, where low, medium, and high energy events are converted into numeric values. Then it compares the event energy to the user’s social battery.

For example, if the user’s social battery is low, a low-energy event should score better than a high-energy party.

Fourth, the system checks the **budget**. If the event is cheaper and leaves more budget, it gets more points.

In the browser version, distance is also included in the score. The function `distanceKm()` calculates the distance between the user location and the event. Then closer events can receive more points.

The final result is a score, and the events with the highest scores become the top recommendations.

**Simple example to say:**

If the user chooses low social battery, books, calm mood, and small group, then a calm book club or reading event will probably score higher than a loud concert.

---

## 7. Data Structures Used in the Recommendation System

**Time:** 1.5 minutes

**What to say:**

The project uses several important data structures.

The first one is **lists or arrays**. We use lists to store all events, all recommendations, rejected events, and route points. Lists are useful because we often need to loop through events and display them in order.

The second one is **dictionaries or hash maps**. In Python, dictionaries are used for user data, event fields, score components, and graph adjacency lists. In JavaScript, `Map` objects are used in functions like `buildIndexes()`, `buildRouteGraph()`, and route algorithms.

The third one is **sets**. Sets are very important in this project because user interests and event tags can be compared quickly. For example, in Python, `user.interests & event.tags` finds the common interests. In JavaScript, the project uses `Set` objects and helper functions like `intersection()` and `unionSets()`.

The fourth one is a **priority queue or heap**. In Python, the project uses `heapq` in `recommend_top_k()`. In the browser version, the project implements heap behavior manually with `bubbleUp()`, `bubbleDown()`, `pushTopK()`, and `sortRecommendations()`.

The heap is useful because we do not need to sort every event from scratch. We can keep only the best `k` events. This makes the recommendation process more efficient.

The fifth structure is a **graph representation**. In Python, `build_recommendation_graph()` creates an adjacency-list graph connecting the user to interests and interests to events. In the browser, route graphs and nearby road graphs are also represented using nodes and edges.

This is why the project fits the Data Structures and Algorithms course: the app is built around real use cases for lists, dictionaries, sets, heaps, and graphs.

---

## 8. Sorting and Ranking

**Time:** 45 seconds

**What to say:**

After scores are calculated, the project ranks the events.

In the browser version, `compareItems()` compares recommendations by score and then by distance. This means if two events have similar scores, the closer event can be preferred.

The heap functions keep the best recommendations efficiently. After the heap is built, `sortRecommendations()` returns the final ranking.

In the Python version, `recommend_top_k()` uses a fixed-size min heap. The time complexity is `O(n log k)`, where `n` is the number of events and `k` is the number of recommendations we want to show.

This is better than sorting all events when we only need a small top list.

---

## 9. Transition to Presenter 2

**Time:** 15 seconds

**What to say:**

So far, I explained how the project understands the user, filters events, scores them, and ranks the best recommendations. Now, Presenter 2 will explain how the map works and how we use graph algorithms like A* and Dijkstra.

---

# Presenter 2 Notes

## 10. Map Visualization Overview

**Time:** 1 minute

**What to say:**

The second big part of the project is the map visualization.

The browser demo uses **Leaflet** with an OpenStreetMap-style map. This is implemented in `index.html`. The function `initMap()` creates the map, and `renderMap()` updates the event markers, selected event, recommended event, user location, and route.

Each event has latitude and longitude, so it can be shown as a marker on the Munich map. Recommended events can be shown with special pins, and selected events can be highlighted.

The map is useful because recommendations become easier to understand visually. The user does not only see a list of events, but also sees where they are located.

The map also has a full-screen option using the `fullscreenMapButton`, which makes the demo easier to present.

---

## 11. Why We Use Real Routes Instead of Straight Lines

**Time:** 1 minute

**What to say:**

A very important part of the project is that the route should follow roads, not just draw a straight line.

A straight line between the user and an event is only a direct distance. But in a real city, people cannot walk through buildings, rivers, private areas, or blocked spaces. They must follow roads, paths, and intersections.

That is why the project uses route logic. When the user chooses an event and clicks a route action, the app tries to calculate a realistic walking route.

In `selectEvent()`, the browser first tries to get a walking route from OSRM. If that route works, the app uses its geometry to draw the path on the map.

If the external route service does not work, the project falls back to its own route-graph logic. It calls `fetchAStarRoute()` and then `runAStarOnGraph()` to calculate a path through a graph.

This makes the project stronger because it connects real map behavior with graph-search algorithms.

---

## 12. A* Route Explanation

**Time:** 1.5 minutes

**What to say:**

A* is used for finding a route from the user location to a selected event.

A* is a graph-search algorithm. It is similar to Dijkstra, but it also uses a heuristic. A heuristic is an estimate of how far a node is from the target.

In this project, the heuristic is based on distance. The idea is: when we search for a route to one specific event, it is useful to prefer nodes that seem closer to the target.

In the browser code, the main A* function is `runAStarOnGraph(graph, startId, targetId)`. The graph contains nodes and edges from the road route. Each edge has a weight, usually based on distance.

A* keeps track of two values:

- `gScore`: the known cost from the start node to the current node.
- `fScore`: the estimated total cost from start to target, which is `gScore + heuristic`.

The algorithm repeatedly chooses the node with the smallest estimated total cost. When it reaches the target, the path is rebuilt with `reconstructGraphPath()`.

The final path is then drawn on the Leaflet map as a line. The route points are stored in `state.routePoints`, and the visual route nodes are shown with `renderRouteGraphNodes()`.

**Simple way to explain A*:**

A* is like walking through a city while always asking: “Which road has the cheapest distance so far and also seems to move me closer to my destination?”

---

## 13. Dijkstra Reachable-Area Search

**Time:** 1.5 minutes

**What to say:**

Dijkstra is used for a different task. It is not the main recommended route. It is used for the reachable-area search.

The user can click a random point on the map and run a Dijkstra search. The project then finds which events are reachable within about 5 minutes from that clicked point.

This is handled by functions such as `selectDijkstraPoint()`, `fetchRoadGraph()`, `buildNearbyRoadGraph()`, `dijkstraReachable()`, `runNearbyDijkstraSearch()`, and `renderNearbySearch()`.

First, the user clicks somewhere on the map. The project stores that point as the Dijkstra search start.

Then the clicked point is snapped to the nearest road node. Snapping is important because Dijkstra needs to start from a graph node, not from a random pixel on the map.

After that, Dijkstra expands through the road graph. It is like a spider web spreading through the streets. Every time it reaches a node, it checks the shortest known distance to that node.

The search has a limit based on walking time. The project uses walking speed to convert 5 minutes into an approximate distance. So instead of finding only one route, Dijkstra finds all graph nodes and events that are reachable within the limit.

The result is irregular, not a perfect circle, because roads are irregular. A perfect circle would mean the user can move equally in all directions, but in a city the user must follow streets, crossings, and paths.

This is one of the strongest DSA parts of the project because it shows how graphs can model real movement in a city.

---

## 14. Nodes and Intersections Visualization

**Time:** 1 minute

**What to say:**

The project also visualizes nodes and intersections on the route.

In the route view, small dots can represent route nodes or intersections. Larger checkpoint markers can be shown every certain distance, for example every 500 meters. This helps the presenter explain that the route is not just a line; it is made from graph nodes.

Important functions for this are `routeGraphStats()`, `fetchRouteIntersections()`, `fallbackRouteIntersections()`, `analyzeRouteGraph()`, and `renderRouteGraphNodes()`.

The project also includes a route information panel created by `renderRouteGraphInfo()`. This panel explains route distance, estimated walking time, graph nodes, and algorithm comparison.

The map becomes cleaner after choosing “Show route” because the app focuses on the selected path and the selected event. This avoids too many overlapping markers and helps the user understand the route better.

Overlapping markers are a problem because many events in a city can be close to each other. If too many markers are visible at once, the map becomes confusing. The project solves this by showing top recommendations first and letting the user choose when to show all events.

---

## 15. Step-by-Step Program Flow

**Time:** 1 minute

**What to say:**

Now I will quickly explain the full program flow.

First, the user opens `index.html` in the browser. The app loads the map and the default Munich location.

Second, the user enters preferences: social battery, mood, interests, budget, radius, time, group size, and search text.

Third, the app loads events from local data like `munich_events.json`, and it can also use nearby place lookup through Overpass or fallback events.

Fourth, the app filters invalid events using hard constraints.

Fifth, the app scores the valid events and keeps the top recommendations using heap-based ranking.

Sixth, the recommendations are shown as cards and map markers.

Seventh, when the user selects an event, the app calculates a route. It first tries OSRM and then can use A* graph routing as fallback.

Eighth, the map draws the route, shows nodes and checkpoints, and updates the route information panel.

Finally, the user can click another point on the map and run Dijkstra reachable-area search to find events reachable within 5 minutes.

---

## 16. Complexity Analysis

**Time:** 1.5 minutes

**What to say:**

The project also includes Big-O complexity analysis.

Event filtering is usually `O(n)`, because the app may check every event once.

Scoring is also around `O(c * t)`, where `c` is the number of candidate events and `t` is the number of tags or interests being compared. The set intersection makes tag matching efficient.

Building hash indexes is `O(n * t)`, because for each event the app stores time, group size, and tags in hash-map buckets.

Finding candidates with hash maps and sets is faster than scanning everything manually. For example, time matches, group matches, and interest matches can be combined using set intersection.

Top-k ranking with a heap is `O(c log k)`, where `k` is the number of recommendations. This is efficient because `k` is small.

A* complexity is usually written as `O((V + E) log V)` if we use an efficient priority queue, where `V` is the number of nodes and `E` is the number of edges. In the browser implementation, some simplified structures use sets and sorting, so the practical complexity can be higher, but the algorithmic idea is still A* graph search.

Dijkstra also has a typical complexity of `O((V + E) log V)` with a priority queue. In this project it searches reachable nodes within a limit, so it may not need to explore the whole graph.

The most important idea is that graph algorithms allow us to solve route and reachability problems in a way that normal event lists cannot.

---

## 17. Why This Approach Fits a DSA Capstone

**Time:** 1 minute

**What to say:**

This project fits a Data Structures and Algorithms capstone because the data structures and algorithms are not added randomly. They solve real problems in the project.

Hash maps and sets make filtering faster.

A heap helps us keep the best recommendations efficiently.

Sorting and ranking help us show the most compatible events first.

Graphs model real-world roads, events, user location, and relationships.

A* is useful when we have one target event and want a directed shortest path.

Dijkstra is useful when we want to expand from one point and find everything reachable within a time limit.

So A* and Dijkstra are both useful, but for different tasks. A* is goal-directed. Dijkstra is area-directed.

That is why the project is stronger than a simple event recommender.

---

## 18. Example Demo Scenario

**Time:** 1–1.5 minutes

**What to say while demonstrating:**

Let us show one example.

Imagine the user has low social battery. I set the social battery slider to a low value. The user likes books, calm events, indoor activities, and maybe creative events. The budget is small, and the preferred group size is small or solo.

Now the system filters events that do not match. For example, expensive or high-energy party events are less likely to appear.

The best recommendation may be something like a book club, museum evening, reading event, or calm creative workshop.

Now I click the recommended event and choose the route option. The app calculates a route from the user location to the event and draws it on the map. The path follows roads instead of a straight line.

Then I can click another random point on the map and run the Dijkstra nearby search. The algorithm expands from the clicked point through the road network and shows events reachable within around 5 minutes.

This shows both sides of the project: recommendation and graph-based movement.

---

## 19. Limitations

**Time:** 45 seconds

**What to say:**

The project also has limitations.

The event data is limited. Some events come from local JSON data, and some can come from map-based lookup or fallback data.

The road graph may not perfectly match Google Maps. The project uses OpenStreetMap-related data and route services, so accuracy depends on available data and API responses.

Event locations may need snapping to the nearest road node, because an event coordinate is not always exactly on a road.

The reachable-area search is an approximation. Walking speed and road data are simplified.

Map visualization can also become crowded if too many event markers appear at the same time.

These limitations are normal for a capstone demo, and they also show good future improvement opportunities.

---

## 20. Future Improvements

**Time:** 45 seconds

**What to say:**

In the future, the project could be improved in several ways.

We could connect more real live event APIs, such as Ticketmaster, Eventbrite, or local Munich event sources.

We could improve travel time by supporting walking, biking, and public transportation separately.

We could use a more accurate road graph and better snapping of events to roads.

We could add user accounts, saved favorite events, and recommendation history.

The UI could also be improved with better marker clustering, smoother route animations, and more detailed event pages.

A more advanced recommendation model could learn from user feedback, but for this capstone we focused on clear data structures and explainable algorithms.

---

## 21. Final Conclusion

**Time:** 45 seconds

**What to say:**

To conclude, our project is a Social Battery Event Recommender that combines user preferences, event filtering, scoring, ranking, map visualization, and graph algorithms.

The main strength of the project is that it connects a real user problem with real Data Structures and Algorithms.

The user gets personalized event recommendations, and the system uses hash maps, sets, heaps, sorting, graph representation, A*, and Dijkstra to make the project efficient and meaningful.

A* is used for a selected route to one event, while Dijkstra is used for reachable-area search from a clicked location.

This makes the project more than a simple list of events. It becomes an interactive, algorithm-based system that helps users find events that fit their energy, interests, and location.

Thank you for listening.

---

# Optional Backup Answers for Professor Questions

## Question: Why did you use both A* and Dijkstra?

**Answer:**

We used them for different tasks. A* is used when the user selects one event and wants a route to that specific target. It uses a heuristic, so it can focus the search toward the destination. Dijkstra is used for reachable-area search, where the goal is not one target, but all events reachable within 5 minutes. So A* is target-based, and Dijkstra is area-based.

---

## Question: Why not just use distance in a straight line?

**Answer:**

A straight line is not realistic in a city. The user cannot walk through buildings, rivers, or private areas. A road graph is better because it represents real movement through roads and intersections. That is why the route follows road geometry instead of only using direct distance.

---

## Question: Why is the Dijkstra reachable area irregular?

**Answer:**

It is irregular because streets are irregular. A perfect circle would mean the user can move freely in every direction, but in a city the user must follow roads and paths. Dijkstra expands through the actual graph, so the result depends on road connections.

---

## Question: What is the most important data structure in your project?

**Answer:**

There is not only one. Sets are very important for matching user interests with event tags. Hash maps are important for fast indexing by time, group size, and tags. The heap is important for efficient top-k ranking. Graphs are important for routes and reachable-area search.

---

## Question: What is the difference between filtering and scoring?

**Answer:**

Filtering removes events that are not valid. For example, events that are over budget, full, at the wrong time, or wrong group size. Scoring ranks the remaining valid events by how well they match the user’s mood, interests, social battery, budget, distance, and energy.

---

## Question: What is the complexity of your recommender?

**Answer:**

Filtering is `O(n)` because we may check all events. Building indexes is about `O(n * t)`, where `t` is the number of tags per event. Top-k ranking with a heap is `O(c log k)`, where `c` is the number of candidates and `k` is the number of recommendations. This is efficient because we only keep the best few results.

---

## Question: Where is the project logic implemented?

**Answer:**

The browser demo is mostly implemented in `index.html`. It includes the UI, map, recommender, scoring, heap ranking, A* route fallback, Dijkstra reachable search, and visualization. The event data is in `munich_events.json`. The clean Python algorithm implementation is in `social_battery_recommender.py`, where we have dataclasses, filtering, scoring, hash indexes, top-k heap ranking, and recommendation graph functions. Tests are in `test_social_battery_recommender.py`.

---

# Very Short Version if Time Is Limited

If the presentation must be closer to 10 minutes, reduce the explanation like this:

- Presenter 1 should shorten sections 4, 7, and 8.
- Presenter 2 should shorten sections 14, 19, and 20.
- Keep the A* and Dijkstra explanation, because those are the strongest algorithm parts.
- Keep the example demo scenario, because it makes the project easy to understand.

---

# Final Timing Checklist

| Part | Presenter | Approx. Time |
|---|---:|---:|
| Opening + problem | Presenter 1 | 2 min |
| Inputs + data | Presenter 1 | 2 min |
| Filtering + scoring | Presenter 1 | 2.5 min |
| Data structures + ranking | Presenter 1 | 1.5 min |
| Map + route idea | Presenter 2 | 2 min |
| A* explanation | Presenter 2 | 1.5 min |
| Dijkstra explanation | Presenter 2 | 1.5 min |
| Visualization + program flow | Presenter 2 | 2 min |
| Complexity + conclusion | Presenter 2 | 2 min |
| **Total** | **Both** | **13–15 min** |

