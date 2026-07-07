import { toRad, distanceKm, roadSeconds } from "@/lib/geo";
import { LANDMARKS } from "@/lib/data/landmarks";
import { overpassFetch } from "@/lib/routing/overpass";
import type { EventRecord, LatLon } from "@/types";

export interface RoadNode extends LatLon {
  id: number;
  kind: string;
  event?: EventRecord | null;
}

export interface RoadEdge {
  id: number;
  weight: number;
}

export interface RoadNetwork {
  nodes: RoadNode[];
  adjacency: Map<number, RoadEdge[]>;
  originId: number;
  snappedOrigin: RoadNode;
  source: string;
}

export interface AStarNetwork {
  nodes: RoadNode[];
  adjacency: Map<number, RoadEdge[]>;
  startId: number;
  targetId: number;
  source: string;
}

export function pointKey(point: LatLon): string {
  return `${point.lat.toFixed(5)},${point.lon.toFixed(5)}`;
}

export function sortAroundCentroid<T extends LatLon>(points: T[]): T[] {
  if (!points.length) return [];
  const center = points.reduce(
    (sum, point) => ({ lat: sum.lat + point.lat / points.length, lon: sum.lon + point.lon / points.length }),
    { lat: 0, lon: 0 },
  );
  return [...points].sort(
    (a, b) => Math.atan2(a.lat - center.lat, a.lon - center.lon) - Math.atan2(b.lat - center.lat, b.lon - center.lon),
  );
}

export function buildNearbyRoadGraph(origin: LatLon, searchEvents: EventRecord[]): RoadNetwork {
  const nodes: RoadNode[] = [{ ...origin, id: 0, kind: "origin" }];
  const seen = new Set([pointKey(origin)]);
  const addNode = (point: LatLon & { event?: EventRecord }, kind: string) => {
    const key = pointKey(point);
    if (seen.has(key)) return;
    seen.add(key);
    nodes.push({ lat: point.lat, lon: point.lon, id: nodes.length, kind, event: point.event || null });
  };

  LANDMARKS.forEach((landmark) => addNode(landmark, "landmark"));
  searchEvents.forEach((event) => addNode({ ...event, event }, "event"));
  const latKm = 1 / 111;
  const lonKm = 1 / (111 * Math.cos(toRad(origin.lat)));
  [0.75, 1.5, 2.25, 3].forEach((radiusKm) => {
    for (let index = 0; index < 12; index += 1) {
      const angle = (Math.PI * 2 * index) / 12 + radiusKm * 0.27;
      addNode(
        {
          lat: origin.lat + Math.sin(angle) * radiusKm * latKm,
          lon: origin.lon + Math.cos(angle) * radiusKm * lonKm,
        },
        "junction",
      );
    }
  });

  const adjacency = new Map<number, RoadEdge[]>(nodes.map((node) => [node.id, []]));
  nodes.forEach((left, leftIndex) => {
    nodes.slice(leftIndex + 1).forEach((right) => {
      const weight = roadSeconds(left, right);
      const closeEnough = weight <= (left.kind === "event" || right.kind === "event" ? 300 : 320);
      if (!closeEnough) return;
      adjacency.get(left.id)!.push({ id: right.id, weight });
      adjacency.get(right.id)!.push({ id: left.id, weight });
    });
  });
  return { nodes, adjacency, originId: 0, snappedOrigin: nodes[0], source: "local fallback graph" };
}

export async function fetchRoadGraph(origin: LatLon, searchEvents: EventRecord[]): Promise<RoadNetwork> {
  const roadRadiusMeters = 1800;
  const query = `
    [out:json][timeout:9];
    way(around:${roadRadiusMeters},${origin.lat},${origin.lon})["highway"]["highway"!~"motorway|motorway_link|trunk|trunk_link|primary"]["access"!~"private|no"];
    out geom;
  `;
  const elements = await overpassFetch(query);
  const nodes: RoadNode[] = [];
  const byKey = new Map<string, number>();
  const addRoadNode = (point: LatLon): number => {
    const key = pointKey(point);
    if (byKey.has(key)) return byKey.get(key)!;
    const node: RoadNode = { lat: point.lat, lon: point.lon, id: nodes.length, kind: "road" };
    byKey.set(key, node.id);
    nodes.push(node);
    return node.id;
  };

  const adjacency = new Map<number, RoadEdge[]>();
  const addEdge = (leftId: number, rightId: number) => {
    if (leftId === rightId) return;
    if (!adjacency.has(leftId)) adjacency.set(leftId, []);
    if (!adjacency.has(rightId)) adjacency.set(rightId, []);
    const weight = roadSeconds(nodes[leftId], nodes[rightId]);
    adjacency.get(leftId)!.push({ id: rightId, weight });
    adjacency.get(rightId)!.push({ id: leftId, weight });
  };

  elements.forEach((way) => {
    const geometry = way.geometry || [];
    for (let index = 1; index < geometry.length; index += 1) {
      const leftId = addRoadNode(geometry[index - 1]);
      const rightId = addRoadNode(geometry[index]);
      addEdge(leftId, rightId);
    }
  });
  if (nodes.length < 3) throw new Error("No road geometry found");

  nodes.forEach((node) => {
    if (!adjacency.has(node.id)) adjacency.set(node.id, []);
  });

  const nearestRoadId = (point: LatLon) => {
    let bestId = 0;
    let bestDistance = Infinity;
    nodes.forEach((node) => {
      if (node.kind !== "road") return;
      const currentDistance = roadSeconds(point, node);
      if (currentDistance < bestDistance) {
        bestDistance = currentDistance;
        bestId = node.id;
      }
    });
    return { id: bestId, distance: bestDistance };
  };

  const attachPoint = (point: LatLon, kind: string, event: EventRecord | null = null) => {
    const node: RoadNode = { lat: point.lat, lon: point.lon, id: nodes.length, kind, event };
    nodes.push(node);
    adjacency.set(node.id, []);
    const nearest = nearestRoadId(point);
    addEdge(node.id, nearest.id);
    return { node, nearest };
  };

  const originSnap = attachPoint(origin, "origin");
  searchEvents.forEach((event) => attachPoint(event, "event", event));
  return {
    nodes,
    adjacency,
    source: "real OSM roads",
    originId: originSnap.nearest.id,
    snappedOrigin: nodes[originSnap.nearest.id],
  };
}

export async function fetchAStarRoute(start: LatLon, target: LatLon): Promise<AStarNetwork> {
  const latPad = Math.max(0.012, Math.abs(target.lat - start.lat) * 0.35 + 0.01);
  const lonPad = Math.max(0.016, Math.abs(target.lon - start.lon) * 0.35 + 0.01);
  const south = Math.min(start.lat, target.lat) - latPad;
  const north = Math.max(start.lat, target.lat) + latPad;
  const west = Math.min(start.lon, target.lon) - lonPad;
  const east = Math.max(start.lon, target.lon) + lonPad;
  const query = `
    [out:json][timeout:12];
    way(${south},${west},${north},${east})["highway"]["highway"!~"motorway|motorway_link|trunk|trunk_link|primary"]["access"!~"private|no"];
    out geom;
  `;
  const elements = await overpassFetch(query);
  const nodes: RoadNode[] = [];
  const adjacency = new Map<number, RoadEdge[]>();
  const byKey = new Map<string, number>();

  const addRoadNode = (point: LatLon): number => {
    const key = pointKey(point);
    if (byKey.has(key)) return byKey.get(key)!;
    const node: RoadNode = { lat: point.lat, lon: point.lon, id: nodes.length, kind: "road" };
    byKey.set(key, node.id);
    nodes.push(node);
    adjacency.set(node.id, []);
    return node.id;
  };

  const addEdge = (leftId: number, rightId: number) => {
    if (leftId === rightId) return;
    const left = nodes[leftId];
    const right = nodes[rightId];
    const weight = distanceKm(left, right);
    adjacency.get(leftId)!.push({ id: rightId, weight });
    adjacency.get(rightId)!.push({ id: leftId, weight });
  };

  elements.forEach((way) => {
    const geometry = way.geometry || [];
    for (let index = 1; index < geometry.length; index += 1) {
      const leftId = addRoadNode(geometry[index - 1]);
      const rightId = addRoadNode(geometry[index]);
      addEdge(leftId, rightId);
    }
  });

  if (nodes.length < 4) throw new Error("No road network found between the selected points");

  const nearestRoadNode = (point: LatLon) => {
    let bestId = -1;
    let bestDistance = Infinity;
    nodes.forEach((node) => {
      const currentDistance = distanceKm(point, node);
      if (currentDistance < bestDistance) {
        bestDistance = currentDistance;
        bestId = node.id;
      }
    });
    return { id: bestId, distance: bestDistance };
  };

  const attachPoint = (point: LatLon, kind: string, event: EventRecord | null = null) => {
    const node: RoadNode = { lat: point.lat, lon: point.lon, id: nodes.length, kind, event };
    nodes.push(node);
    adjacency.set(node.id, []);
    const nearest = nearestRoadNode(point);
    if (!Number.isFinite(nearest.distance) || nearest.distance > 1.5) {
      throw new Error(`No connected road near the ${kind === "origin" ? "current location" : "selected event"}`);
    }
    addEdge(node.id, nearest.id);
    return node.id;
  };

  const startId = attachPoint(start, "origin");
  const targetId = attachPoint(target, "target", target as EventRecord);
  return { nodes, adjacency, startId, targetId, source: "A* road graph" };
}
