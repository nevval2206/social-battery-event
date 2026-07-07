"use client";

import { formatRouteDistance } from "@/lib/routing/routeGeometry";
import type { AppState } from "@/hooks/useAppState";

export default function RouteGraphInfo(app: AppState) {
  const dijkstraButton = (
    <div className="segmented" aria-label="Route algorithm choice">
      <button type="button" aria-pressed="true">
        A* route
      </button>
      <button
        type="button"
        className={app.selectedDijkstraPoint ? "search-mode" : ""}
        disabled={app.dijkstraSearchRunning}
        onClick={() => void app.runNearbyDijkstraSearch()}
      >
        {app.dijkstraSearchRunning ? "Searching..." : "Dijkstra 5 min search"}
      </button>
    </div>
  );

  if (app.routeMode === "error") {
    return (
      <section className="route-graph-info" id="routeGraphInfo" aria-live="polite">
        <h2>Route Graph Overlay</h2>
        <p>{app.locationStatus}</p>
        {dijkstraButton}
        <p>Try a different event or move closer to a road network.</p>
      </section>
    );
  }

  if (!app.routePoints.length || app.routeMode === "loading") {
    return (
      <section className="route-graph-info" id="routeGraphInfo" aria-live="polite">
        <h2>Route Graph Overlay</h2>
        <p>Select an event to draw educational graph nodes over the existing route.</p>
        {dijkstraButton}
      </section>
    );
  }

  const distanceKmValue = app.routeAnalysis?.totalKm ?? app.routeDistanceKm ?? 0;
  const graphNodes = app.routeAnalysis?.nodes?.filter((node) => node.type === "intersection").length || 0;
  const checkpointNodes = distanceKmValue > 0 ? Math.floor((distanceKmValue * 1000) / 500) : 0;

  return (
    <section className="route-graph-info" id="routeGraphInfo" aria-live="polite">
      <h2>Route Graph Overlay</h2>
      <div className="route-graph-stat">
        <span>Route distance</span>
        <b>{formatRouteDistance(distanceKmValue)}</b>
      </div>
      <div className="route-graph-stat">
        <span>Intersection nodes</span>
        <b>{graphNodes}</b>
      </div>
      <div className="route-graph-stat">
        <span>Checkpoint nodes</span>
        <b>{checkpointNodes}</b>
      </div>
      <div className="route-graph-stat">
        <span>Algorithm used</span>
        <b>✓ {app.routeAlgorithm || "auto"}</b>
      </div>
      <div className="route-graph-stat">
        <span>Visited nodes</span>
        <b>{app.routeAnalysis?.visitedCount || 0}</b>
      </div>
      {dijkstraButton}
      <p>{app.routeAnalysis?.reason || "Select an event to analyze the route with A*."}</p>
      <p>
        {app.selectedDijkstraPoint
          ? "Dijkstra start selected. Click the search button to find events reachable within 5 minutes."
          : "Click any map point first to choose the Dijkstra starting location."}
      </p>
    </section>
  );
}
