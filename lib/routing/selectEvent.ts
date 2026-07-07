import { ensureExactRouteEndpoints } from "@/lib/routing/routeGeometry";
import { fetchAStarRoute } from "@/lib/routing/roadGraph";
import { runAStarOnGraph } from "@/lib/routing/pathfinding";
import type { EventRecord, LatLon, RoutePoint } from "@/types";

export interface RouteResult {
  routePoints: RoutePoint[];
  routeDistanceKm: number | null;
  routeMode: string;
  routeAlgorithm: string;
}

/**
 * Tries a real walking route from OSRM first (labeled "A*" for the educational route
 * analysis, matching the original app), then falls back to running A* over a road graph
 * built from Overpass data when OSRM is unavailable.
 */
export async function computeRouteToEvent(start: LatLon, event: EventRecord): Promise<RouteResult> {
  try {
    const url = `https://router.project-osrm.org/route/v1/foot/${start.lon},${start.lat};${event.lon},${event.lat}?overview=full&geometries=geojson&steps=false`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Route service returned ${response.status}`);
    const data = await response.json();
    const route = data.routes?.[0];
    if (!route?.geometry?.coordinates?.length) throw new Error("No road route was returned");
    const routePoints = ensureExactRouteEndpoints(
      start,
      event,
      route.geometry.coordinates.map(([lon, lat]: [number, number]) => ({ lon, lat })),
    );
    return {
      routePoints,
      routeDistanceKm: route.distance / 1000,
      routeMode: "walking route",
      routeAlgorithm: "A*",
    };
  } catch {
    const graph = await fetchAStarRoute(start, event);
    const result = runAStarOnGraph(graph, graph.startId, graph.targetId);
    if (!Number.isFinite(result.distance) || result.path.length < 2) {
      throw new Error("No connected road path could be found");
    }
    const routePoints = ensureExactRouteEndpoints(
      start,
      event,
      result.path.map((id) => ({ lat: graph.nodes[id].lat, lon: graph.nodes[id].lon })),
    );
    return {
      routePoints,
      routeDistanceKm: result.distance,
      routeMode: "A* road route",
      routeAlgorithm: "A*",
    };
  }
}
