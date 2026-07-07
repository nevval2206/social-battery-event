"use client";

import { useMemo } from "react";
import ConceptCard from "@/components/ConceptCard";
import { LANDMARKS } from "@/lib/data/landmarks";
import { distanceKm, spatialHash } from "@/lib/geo";
import { buildTrie, countTrieNodes, trieSuggestions } from "@/lib/trie";
import { dijkstraPath, aStarPath } from "@/lib/routing/pathfinding";
import type { AppState } from "@/hooks/useAppState";

function bfsNearby(location: { lat: number; lon: number }, eventsToSearch: { id: string; name: string; lat: number; lon: number }[], radiusKm: number): string[] {
  const queue: Array<{ lat: number; lon: number; depth: number }> = [{ lat: location.lat, lon: location.lon, depth: 0 }];
  const seen = new Set(["origin"]);
  const discovered: string[] = [];
  while (queue.length && discovered.length < 8) {
    const current = queue.shift()!;
    eventsToSearch.forEach((event) => {
      if (seen.has(event.id)) return;
      if (distanceKm(current, event) <= radiusKm / 2) {
        seen.add(event.id);
        discovered.push(event.name);
        queue.push({ lat: event.lat, lon: event.lon, depth: current.depth + 1 });
      }
    });
  }
  return discovered;
}

export default function DsaLab(app: AppState) {
  const stats = useMemo(() => {
    const grid = spatialHash(app.result.events);
    const available = app.result.events.filter((event) => event.capacity);
    const nearest = [...available].sort((a, b) => distanceKm(app.location, a) - distanceKm(app.location, b))[0];
    const dijkstra = nearest ? dijkstraPath({ ...app.location, label: "start" }, nearest, LANDMARKS) : { distance: 0, path: [] as string[] };
    const astar = nearest ? aStarPath({ ...app.location, label: "start" }, nearest, LANDMARKS) : { distance: 0, path: [] as string[], explored: 0 };
    const bfs = bfsNearby(app.location, available, app.radiusKm);
    const sortedByPrice = [...available].sort((a, b) => a.cost - b.cost).slice(0, 3).map((event) => event.name);
    const learned = Object.values(app.feedback).filter((value) => value !== 0).length;
    const gridCells = [...grid.entries()].slice(0, 9);
    const feedbackValues = Object.values(app.feedback).slice(0, 5);

    const words = new Set<string>();
    app.result.events.forEach((event) => {
      words.add(event.name);
      event.tags.forEach((tag) => words.add(tag));
      words.add(event.time);
      words.add(event.group);
      words.add(event.energy);
      if (event.cost === 0) words.add("free");
    });
    const trie = buildTrie([...words]);
    const suggestions = app.searchQuery.trim() ? trieSuggestions(trie, app.searchQuery.trim()) : [...words].slice(0, 8);

    const top = app.result.ranked[0];
    const routeTarget = (app.selectedEventId ? app.events.find((event) => event.id === app.selectedEventId) : top?.event) || nearest;
    const selectedRoute = routeTarget ? aStarPath({ ...app.location, label: "start" }, routeTarget, LANDMARKS) : astar;
    const directDistance = nearest ? distanceKm(app.location, nearest) : 0;

    return {
      grid,
      gridCells,
      nearest,
      dijkstra,
      astar,
      bfs,
      sortedByPrice,
      learned,
      feedbackValues,
      trieNodes: countTrieNodes(trie),
      suggestions,
      routeTarget,
      selectedRoute,
      directDistance,
    };
  }, [app.result, app.location, app.radiusKm, app.searchQuery, app.selectedEventId, app.events, app.feedback]);

  const { nearest, dijkstra, astar, bfs, sortedByPrice, routeTarget, selectedRoute, directDistance, gridCells, grid } = stats;

  return (
    <section className="panel">
      <h2>DSA Lab</h2>
      <div className="steps" id="dsaLab">
        <ConceptCard
          className="dsa-card"
          title="Trie search"
          summary={`${stats.trieNodes} trie nodes search ${app.result.searchCount} visible event/tag strings.`}
          visual={
            <svg viewBox="0 0 260 126" role="img" aria-label="Trie search diagram" className="mini-visual">
              <line x1={130} y1={22} x2={76} y2={64} stroke="#8fc7e8" strokeWidth={3} />
              <line x1={130} y1={22} x2={130} y2={64} stroke="#8fc7e8" strokeWidth={3} />
              <line x1={130} y1={22} x2={184} y2={64} stroke="#8fc7e8" strokeWidth={3} />
              <circle cx={130} cy={22} r={16} fill="#f0c95d" />
              <text x={130} y={27} textAnchor="middle" fontSize={13} fontWeight={800}>
                root
              </text>
              <circle cx={76} cy={64} r={16} fill="#9fe0c0" />
              <text x={76} y={69} textAnchor="middle" fontSize={13} fontWeight={800}>
                a
              </text>
              <circle cx={130} cy={64} r={16} fill="#9fe0c0" />
              <text x={130} y={69} textAnchor="middle" fontSize={13} fontWeight={800}>
                m
              </text>
              <circle cx={184} cy={64} r={16} fill="#9fe0c0" />
              <text x={184} y={69} textAnchor="middle" fontSize={13} fontWeight={800}>
                f
              </text>
              <text x={130} y={108} textAnchor="middle" fill="#f6f0e7" fontSize={13}>
                {stats.suggestions.length} prefix matches
              </text>
            </svg>
          }
        >
          The search box is like looking up a contact by typing the first few letters. Instead of reading every full event name again,
          the trie follows one character path and returns matching names/tags. In this app it updates every time the search changes, so
          the prefix count is tied to the current dataset view.
        </ConceptCard>

        <ConceptCard
          className="dsa-card"
          title="Spatial hash"
          summary="Events are grouped into grid cells for faster nearby lookup."
          visual={
            <svg viewBox="0 0 260 126" role="img" aria-label="Spatial hash grid diagram" className="mini-visual">
              {Array.from({ length: 3 }).map((_, y) =>
                Array.from({ length: 3 }).map((__, x) => {
                  const bucket = gridCells[y * 3 + x]?.[1]?.length || 0;
                  return (
                    <g key={`${y}-${x}`}>
                      <rect x={42 + x * 58} y={18 + y * 28} width={52} height={24} rx={5} fill={bucket ? "#37b77a" : "#26312c"} />
                      <text x={68 + x * 58} y={34 + y * 28} textAnchor="middle" fill="#f6f0e7" fontSize={11}>
                        {bucket}
                      </text>
                    </g>
                  );
                }),
              )}
              <text x={130} y={112} textAnchor="middle" fill="#f6f0e7" fontSize={13}>
                {grid.size} occupied buckets
              </text>
            </svg>
          }
        >
          Think of Munich as a sheet of graph paper. If you are near Marienplatz, the app first checks the cells around that area
          instead of every event in the city. That makes wider radius searches feel instant while still being connected to the map.
        </ConceptCard>

        <ConceptCard
          className="dsa-card"
          title="BFS discovery"
          summary={bfs.length ? bfs.slice(0, 2).join(", ") : "No nearby layer discovered yet."}
          visual={
            <svg viewBox="0 0 260 126" role="img" aria-label="BFS discovery diagram" className="mini-visual">
              <circle cx={42} cy={64} r={14} fill="#f0c95d" />
              <text x={42} y={68} textAnchor="middle" fontSize={11} fontWeight={800}>
                S
              </text>
              {[92, 142, 192].map((x, i) => (
                <g key={x}>
                  <line x1={i ? x - 50 : 56} y1={64} x2={x - 14} y2={64} stroke="#8fc7e8" strokeWidth={3} />
                  <circle cx={x} cy={64} r={14} fill="#9fe0c0" />
                  <text x={x} y={68} textAnchor="middle" fontSize={11} fontWeight={800}>
                    {i + 1}
                  </text>
                </g>
              ))}
              <text x={130} y={108} textAnchor="middle" fill="#f6f0e7" fontSize={13}>
                {bfs.length} discovered events
              </text>
            </svg>
          }
        >
          BFS is useful when every step has the same cost. Everyday example: if every subway stop counts as one move, BFS finds the
          option with the fewest stops. Here it explains nearby discovery layers inside the selected {app.radiusKm.toFixed(1)} km radius.
        </ConceptCard>

        <ConceptCard
          className="dsa-card"
          title="Dijkstra path"
          summary={nearest ? dijkstra.path.slice(0, 3).join(" -> ") : "No target event."}
          visual={
            <svg viewBox="0 0 260 126" role="img" aria-label="Dijkstra path diagram" className="mini-visual">
              <polyline points="32,88 82,40 132,70 184,32 226,78" fill="none" stroke="#37b77a" strokeWidth={5} strokeLinecap="round" />
              {[
                [32, 88, "U"],
                [82, 40, "L"],
                [132, 70, "M"],
                [184, 32, "P"],
                [226, 78, "E"],
              ].map(([x, y, t]) => (
                <g key={t}>
                  <circle cx={x as number} cy={y as number} r={14} fill="#f0c95d" />
                  <text x={x as number} y={(y as number) + 4} textAnchor="middle" fontSize={11} fontWeight={800}>
                    {t}
                  </text>
                </g>
              ))}
              <text x={130} y={112} textAnchor="middle" fill="#f6f0e7" fontSize={13}>
                {nearest ? `${dijkstra.distance.toFixed(2)} km shortest model` : "No target"}
              </text>
            </svg>
          }
        >
          Dijkstra is the careful option: it guarantees the shortest weighted path when road segments or landmark jumps have different
          costs. It is like comparing every realistic route price before choosing. For {nearest ? nearest.name : "the selected event"},
          the model route is {dijkstra.distance.toFixed(2)} km.
        </ConceptCard>

        <ConceptCard
          className="dsa-card"
          title="A* route search"
          summary={routeTarget ? `Heuristic target: ${routeTarget.name}` : "Pick an event to see A*."}
          visual={
            <svg viewBox="0 0 260 126" role="img" aria-label="A star path diagram" className="mini-visual">
              <line x1={34} y1={92} x2={218} y2={34} stroke="#8fc7e8" strokeWidth={2} strokeDasharray="6 6" />
              <polyline points="34,92 84,78 132,58 178,48 218,34" fill="none" stroke="#f0c95d" strokeWidth={5} strokeLinecap="round" />
              {[
                [34, 92, "S"],
                [84, 78, "g"],
                [132, 58, "f"],
                [178, 48, "h"],
                [218, 34, "T"],
              ].map(([x, y, t]) => (
                <g key={t}>
                  <circle cx={x as number} cy={y as number} r={14} fill={t === "T" ? "#37b77a" : "#f3a39a"} />
                  <text x={x as number} y={(y as number) + 4} textAnchor="middle" fontSize={11} fontWeight={800}>
                    {t}
                  </text>
                </g>
              ))}
              <text x={130} y={114} textAnchor="middle" fill="#f6f0e7" fontSize={13}>
                {routeTarget ? `${selectedRoute.explored} explored nodes` : "No target"}
              </text>
            </svg>
          }
        >
          A* adds a hint: straight-line distance to the goal. Everyday example: if you are walking to a visible tower, you still follow
          streets, but you prefer streets that point toward the tower. In this project A* is useful after an event is selected because
          the destination is known.
        </ConceptCard>

        <ConceptCard
          className="dsa-card"
          title="BST sorted view"
          summary={`Lowest cost: ${sortedByPrice.join(", ") || "none"}.`}
          visual={
            <svg viewBox="0 0 260 126" role="img" aria-label="BST sorted view diagram" className="mini-visual">
              <line x1={130} y1={28} x2={84} y2={70} stroke="#8fc7e8" strokeWidth={3} />
              <line x1={130} y1={28} x2={176} y2={70} stroke="#8fc7e8" strokeWidth={3} />
              <circle cx={130} cy={28} r={18} fill="#f0c95d" />
              <text x={130} y={33} textAnchor="middle" fontSize={12} fontWeight={800}>
                $
              </text>
              <circle cx={84} cy={70} r={18} fill="#9fe0c0" />
              <text x={84} y={75} textAnchor="middle" fontSize={12} fontWeight={800}>
                low
              </text>
              <circle cx={176} cy={70} r={18} fill="#f3a39a" />
              <text x={176} y={75} textAnchor="middle" fontSize={12} fontWeight={800}>
                high
              </text>
              <text x={130} y={112} textAnchor="middle" fill="#f6f0e7" fontSize={13}>
                {sortedByPrice[0] ? sortedByPrice[0].slice(0, 24) : "none"}
              </text>
            </svg>
          }
        >
          A sorted tree is like keeping your bookshelf ordered by price tags: cheaper events stay on one side, expensive ones on the
          other. In this app the same idea could power &quot;show cheapest first&quot;, &quot;closest first&quot;, or &quot;highest score
          first&quot; without resorting the whole list each time.
        </ConceptCard>

        <ConceptCard
          className="dsa-card"
          title="Feedback weights"
          summary={`${stats.learned} event scores adjusted by like/dislike feedback.`}
          visual={
            <svg viewBox="0 0 260 126" role="img" aria-label="Feedback weights diagram" className="mini-visual">
              {[0, 1, 2, 3, 4].map((i) => {
                const value = stats.feedbackValues[i] || 0;
                const h = Math.min(70, Math.abs(value) * 8 + 10);
                const y = value >= 0 ? 92 - h : 92;
                return <rect key={i} x={44 + i * 36} y={y} width={24} height={h} rx={5} fill={value >= 0 ? "#37b77a" : "#e25d54"} />;
              })}
              <line x1={30} y1={92} x2={226} y2={92} stroke="#f6f0e7" opacity={0.5} />
              <text x={130} y={116} textAnchor="middle" fill="#f6f0e7" fontSize={13}>
                {stats.learned} learned weights
              </text>
            </svg>
          }
        >
          Feedback is a small learned weight table. Liking an event is like telling the app &quot;show me more like this&quot;;
          disliking it pushes similar recommendations lower. The hard filters still matter first, but the score adapts to your choices.
        </ConceptCard>

        <ConceptCard
          className="dsa-card"
          title="Path comparison"
          summary={nearest ? `Closest target: ${nearest.name}; direct ${directDistance.toFixed(2)} km.` : "No route target yet."}
          visual={
            <svg viewBox="0 0 260 126" role="img" aria-label="Shortest path algorithm comparison" className="mini-visual">
              {(
                [
                  ["BFS", bfs.length || 1, "#8fc7e8"],
                  ["Dijkstra", nearest ? dijkstra.path.length : 0, "#37b77a"],
                  ["A*", astar.explored, "#f0c95d"],
                  ["Direct", nearest ? 2 : 0, "#f3a39a"],
                ] as Array<[string, number, string]>
              ).map(([label, value, color], index) => {
                const h = Math.min(72, 14 + Number(value) * 10);
                return (
                  <g key={label}>
                    <rect x={34 + index * 54} y={92 - h} width={34} height={h} rx={7} fill={color} />
                    <text x={51 + index * 54} y={112} textAnchor="middle" fill="#f6f0e7" fontSize={10}>
                      {label}
                    </text>
                  </g>
                );
              })}
              <line x1={26} y1={92} x2={230} y2={92} stroke="#f6f0e7" opacity={0.45} />
            </svg>
          }
        >
          Use BFS when every step costs the same, like counting stops. Use Dijkstra when every edge has a different cost and you need a
          guaranteed shortest path. Use A* when you know the destination and have a good heuristic, because it usually explores fewer
          nodes. Direct distance is fastest to compute, but it ignores real movement constraints.
        </ConceptCard>
      </div>
    </section>
  );
}
