import { toRad, distanceKm } from "@/lib/geo";
import { overpassFetch } from "@/lib/routing/overpass";
import { pointKey } from "@/lib/routing/roadGraph";
import { routeDistanceFromPoints } from "@/lib/routing/routeGeometry";
import { runAStarOnGraph } from "@/lib/routing/pathfinding";
import type { LatLon } from "@/types";

export interface RouteIntersection extends LatLon {
  degree: number;
  distanceKm: number;
  offRouteKm?: number;
  source: string;
}

export interface RouteGraphNode extends LatLon {
  id: number;
  type: "endpoint" | "intersection";
  distanceKm: number;
}

export interface RouteGraph {
  nodes: RouteGraphNode[];
  adjacency: Map<number, Array<{ id: number; weight: number }>>;
}

export interface RouteAnalysis {
  distance: number;
  path: number[];
  visitedCount: number;
  algorithm: string;
  nodeCount: number;
  totalKm: number;
  nodes: RouteGraphNode[];
  reason: string;
}

function nearestPointOnRoute(routePoints: LatLon[], point: LatLon) {
  let best = { point: routePoints[0], distanceKm: Infinity, routeKm: 0 };
  let travelled = 0;
  for (let index = 1; index < routePoints.length; index += 1) {
    const start = routePoints[index - 1];
    const end = routePoints[index];
    const segmentKm = distanceKm(start, end);
    const latScale = 111;
    const lonScale = 111 * Math.cos(toRad((start.lat + end.lat) / 2));
    const sx = start.lon * lonScale;
    const sy = start.lat * latScale;
    const ex = end.lon * lonScale;
    const ey = end.lat * latScale;
    const px = point.lon * lonScale;
    const py = point.lat * latScale;
    const dx = ex - sx;
    const dy = ey - sy;
    const segmentLengthSquared = dx * dx + dy * dy;
    const ratio = segmentLengthSquared ? Math.max(0, Math.min(1, ((px - sx) * dx + (py - sy) * dy) / segmentLengthSquared)) : 0;
    const projected = { lat: start.lat + (end.lat - start.lat) * ratio, lon: start.lon + (end.lon - start.lon) * ratio };
    const currentDistance = distanceKm(point, projected);
    if (currentDistance < best.distanceKm) {
      best = { point: projected, distanceKm: currentDistance, routeKm: travelled + segmentKm * ratio };
    }
    travelled += segmentKm;
  }
  return best;
}

export function fallbackRouteIntersections(routePoints: LatLon[]): RouteIntersection[] {
  if (routePoints.length < 3) return [];
  const found: RouteIntersection[] = [];
  let travelled = 0;
  for (let index = 1; index < routePoints.length - 1; index += 1) {
    travelled += distanceKm(routePoints[index - 1], routePoints[index]);
    const previous = routePoints[index - 1];
    const point = routePoints[index];
    const next = routePoints[index + 1];
    const incoming = Math.atan2(point.lat - previous.lat, point.lon - previous.lon);
    const outgoing = Math.atan2(next.lat - point.lat, next.lon - point.lon);
    const angle = (Math.abs(Math.atan2(Math.sin(outgoing - incoming), Math.cos(outgoing - incoming))) * 180) / Math.PI;
    const separated = !found.length || travelled - found[found.length - 1].distanceKm >= 0.12;
    if (angle >= 26 && separated) found.push({ ...point, distanceKm: travelled, degree: 3, source: "route turn" });
  }
  return found;
}

export async function fetchRouteIntersections(routePoints: LatLon[]): Promise<RouteIntersection[]> {
  if (routePoints.length < 2) return [];
  const latitudes = routePoints.map((point) => point.lat);
  const longitudes = routePoints.map((point) => point.lon);
  const south = Math.min(...latitudes) - 0.008;
  const north = Math.max(...latitudes) + 0.008;
  const west = Math.min(...longitudes) - 0.012;
  const east = Math.max(...longitudes) + 0.012;
  const query = `
    [out:json][timeout:10];
    way(${south},${west},${north},${east})["highway"]["highway"!~"motorway|motorway_link|trunk|trunk_link|primary"]["access"!~"private|no"];
    out geom;
  `;
  const elements = await overpassFetch(query);
  const byKey = new Map<string, { lat: number; lon: number; degree: number; ways: Set<number> }>();

  elements.forEach((way) => {
    const geometry = way.geometry || [];
    for (let index = 1; index < geometry.length; index += 1) {
      [geometry[index - 1], geometry[index]].forEach((point) => {
        const key = pointKey(point);
        if (!byKey.has(key)) byKey.set(key, { lat: point.lat, lon: point.lon, degree: 0, ways: new Set() });
        const node = byKey.get(key)!;
        node.degree += 1;
        node.ways.add(way.id ?? 0);
      });
    }
  });

  const intersections = [...byKey.values()]
    .filter((point) => point.degree >= 3 || point.ways.size >= 2)
    .map((point) => {
      const nearest = nearestPointOnRoute(routePoints, point);
      return { ...point, lat: nearest.point.lat, lon: nearest.point.lon, distanceKm: nearest.routeKm, offRouteKm: nearest.distanceKm, source: "OSM intersection" };
    })
    .filter((point) => (point.offRouteKm ?? 0) <= 0.045)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const compact: RouteIntersection[] = [];
  intersections.forEach((point) => {
    if (!compact.length || point.distanceKm - compact[compact.length - 1].distanceKm >= 0.08) compact.push(point);
  });
  return compact.slice(0, 90);
}

function buildRouteGraph(routePoints: LatLon[], routeIntersections: RouteIntersection[], routeDistanceKm: number | null): RouteGraph {
  const byKey = new Map<string, RouteGraphNode>();
  const nodes: RouteGraphNode[] = [];
  const addNode = (point: LatLon, type: RouteGraphNode["type"], distanceKmValue: number) => {
    const key = `${point.lat.toFixed(6)},${point.lon.toFixed(6)}`;
    if (byKey.has(key)) return byKey.get(key)!;
    const node: RouteGraphNode = { ...point, id: nodes.length, type, distanceKm: distanceKmValue };
    byKey.set(key, node);
    nodes.push(node);
    return node;
  };

  const totalKm = routeDistanceKm ?? routeDistanceFromPoints(routePoints);
  addNode(routePoints[0], "endpoint", 0);
  const intersections = routeIntersections.length ? routeIntersections : fallbackRouteIntersections(routePoints);
  intersections.forEach((point) => addNode(point, "intersection", point.distanceKm));
  addNode(routePoints[routePoints.length - 1], "endpoint", totalKm);

  nodes.sort((a, b) => a.distanceKm - b.distanceKm);
  nodes.forEach((node, index) => {
    node.id = index;
  });
  const adjacency = new Map<number, Array<{ id: number; weight: number }>>(nodes.map((node) => [node.id, []]));
  for (let index = 1; index < nodes.length; index += 1) {
    const previous = nodes[index - 1];
    const current = nodes[index];
    const weight = distanceKm(previous, current);
    adjacency.get(previous.id)!.push({ id: current.id, weight });
    adjacency.get(current.id)!.push({ id: previous.id, weight });
  }
  return { nodes, adjacency };
}

export function analyzeRouteGraph(
  routePoints: LatLon[],
  routeIntersections: RouteIntersection[],
  routeDistanceKm: number | null,
): RouteAnalysis | null {
  const graph = buildRouteGraph(routePoints, routeIntersections, routeDistanceKm);
  if (graph.nodes.length < 2) return null;
  const totalKm = routeDistanceKm ?? routeDistanceFromPoints(routePoints);
  const result = runAStarOnGraph(graph, 0, graph.nodes.length - 1);
  return {
    ...result,
    algorithm: "A*",
    nodeCount: graph.nodes.length,
    totalKm,
    nodes: graph.nodes,
    reason: "A* is used for the selected event route because the destination is known and its heuristic focuses the search toward that target.",
  };
}
