"use client";

import ConceptCard from "@/components/ConceptCard";
import { ComplexityVisual, DijkstraAstarVisual, HashVisual, HeapVisual, RouteNodesVisual, SetVisual } from "@/components/ConceptVisuals";
import type { AppState } from "@/hooks/useAppState";

export default function AlgorithmPanel({ result }: Pick<AppState, "result">) {
  return (
    <section className="panel">
      <h2>Concepts Used in This Project</h2>
      <div className="steps" id="algorithmPanel">
        <ConceptCard
          title="Dictionaries / Maps"
          summary="Fast access to event records"
          visual={
            <HashVisual
              entries={[
                ["evening", result.indexes.byTime.get("evening")?.size || 0],
                ["small", result.indexes.byGroup.get("small")?.size || 0],
                ["art", result.indexes.byTag.get("art")?.size || 0],
              ]}
              color="#37b77a"
            />
          }
        >
          <b>How we use it:</b> event records and user choices have named fields such as cost, time, tags, mood, and source. The app
          builds Map indexes such as evening -&gt; matching events ({result.indexes.byTime.get("evening")?.size || 0}), small -&gt; matching
          events ({result.indexes.byGroup.get("small")?.size || 0}), and art -&gt; matching events ({result.indexes.byTag.get("art")?.size || 0}).
          <br />
          <br />
          <b>Why this instead of a plain list only:</b> a list is good for storing all events, but a Map is better when we need to jump
          directly to a group of matching events instead of checking unrelated records first.
          <br />
          <br />
          <b>Why not a database here:</b> the demo dataset is small and local, so an in-memory Map is simpler and easier to explain for a
          DSA presentation.
        </ConceptCard>
        <ConceptCard title="Sets" summary="Clean interest matching" visual={<SetVisual />}>
          <b>How we use it:</b> selected user interests are compared with event tags. The overlap becomes part of the recommendation
          score.
          <br />
          <br />
          <b>Why this instead of nested loops:</b> set-style intersection expresses the exact idea directly: interests ∩ event tags.
          <br />
          <br />
          <b>Why not a graph for this part:</b> interest matching is not path traversal; it is just overlap between two groups of labels.
        </ConceptCard>
        <ConceptCard title="Heap / Priority Queue" summary="Keep the best recommendations" visual={<HeapVisual />}>
          <b>How we use it:</b> after filtering and scoring, a fixed-size min heap keeps the best recommendation cards. If a new valid
          event scores higher than the current lowest top event, it replaces it.
          <br />
          <br />
          <b>Why this instead of sorting everything:</b> sorting ranks the whole valid list even when we only need the top few. A heap
          scales better for larger event lists.
          <br />
          <br />
          <b>Why not repeated max search:</b> repeatedly searching for the best event is more manual and less efficient than maintaining a
          priority queue.
        </ConceptCard>
        <ConceptCard
          title="Normalized Scoring"
          summary="Final score is 0-100%"
          visual={
            <ComplexityVisual
              stages={[
                { t: "tags", h: 48, c: "#37b77a" },
                { t: "mood", h: 38, c: "#8fc7e8" },
                { t: "energy", h: 58, c: "#f0c95d" },
                { t: "100%", h: 70, c: "#f3a39a" },
              ]}
            />
          }
        >
          <b>How we use it:</b> every valid event receives points from interest matches, mood fit, social battery fit, budget, distance,
          feedback, and low-battery calm bonus. The raw score is clamped and rounded so the UI always shows a clean percentage.
          <br />
          <br />
          <b>Why this instead of simple sorting by distance or price:</b> distance or price alone does not answer whether the event fits
          the user&apos;s current state.
          <br />
          <br />
          <b>Why not machine learning:</b> this capstone needs transparent DSA logic. A hand-built score is easier to explain and debug.
        </ConceptCard>
        <ConceptCard title="Route Graph Nodes" summary="Intersections on the route" visual={<RouteNodesVisual />}>
          <b>How we use it:</b> the visible OSRM walking route is converted into a compact graph. Blue nodes are projected from nearby
          OpenStreetMap road intersections where multiple road choices exist along the chosen path. Checkpoint nodes mark distance along
          the line.
          <br />
          <br />
          <b>Why this instead of showing every geometry point:</b> every road-shape vertex creates clutter and does not always represent
          a choice. Intersection nodes make the graph easier to explain and read.
        </ConceptCard>
        <ConceptCard title="Dijkstra and A*" summary="Separate algorithm jobs" visual={<DijkstraAstarVisual />}>
          <b>How we use it:</b> selected event routes use A* because the target is known. Clicking a map point and running the Dijkstra
          search finds events reachable within 5 minutes and draws an irregular connected road web.
          <br />
          <br />
          <b>Why Dijkstra for nearby search:</b> it expands by accumulated edge distance from the clicked point, which better represents
          road-connected reachability than a perfect circle.
          <br />
          <br />
          <b>Why A* for routes:</b> A* uses the destination as a heuristic while still following the road route geometry returned by OSRM.
        </ConceptCard>
      </div>
    </section>
  );
}
