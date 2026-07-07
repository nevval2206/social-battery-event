import { distanceKm } from "@/lib/geo";
import type { RoadEdge, RoadNode } from "@/lib/routing/roadGraph";
import type { LatLon } from "@/types";

interface Graph<TNode extends LatLon & { id: number } = RoadNode> {
  nodes: TNode[];
  adjacency: Map<number, RoadEdge[]>;
}

export function reconstructGraphPath(previous: Map<number, number>, targetId: number): number[] {
  const path: number[] = [];
  let current: number | undefined = targetId;
  while (current !== undefined) {
    path.unshift(current);
    current = previous.get(current);
  }
  return path;
}

export function runAStarOnGraph<TNode extends LatLon & { id: number }>(graph: Graph<TNode>, startId: number, targetId: number) {
  const target = graph.nodes[targetId];
  const open = new Set([startId]);
  const closed = new Set<number>();
  const previous = new Map<number, number>();
  const g = new Map(graph.nodes.map((node) => [node.id, Infinity]));
  const f = new Map(graph.nodes.map((node) => [node.id, Infinity]));
  g.set(startId, 0);
  f.set(startId, distanceKm(graph.nodes[startId], target));

  while (open.size) {
    const currentId = [...open].sort((a, b) => f.get(a)! - f.get(b)!)[0];
    if (currentId === targetId) break;
    open.delete(currentId);
    closed.add(currentId);
    (graph.adjacency.get(currentId) || []).forEach((edge) => {
      if (closed.has(edge.id)) return;
      const candidate = g.get(currentId)! + edge.weight;
      if (candidate < g.get(edge.id)!) {
        previous.set(edge.id, currentId);
        g.set(edge.id, candidate);
        f.set(edge.id, candidate + distanceKm(graph.nodes[edge.id], target));
        open.add(edge.id);
      }
    });
  }

  return {
    distance: g.get(targetId)!,
    path: reconstructGraphPath(previous, targetId),
    visitedCount: closed.size + (open.has(targetId) ? 1 : 0),
  };
}

/** Dijkstra "reachable within a time/distance limit" search — expands outward from the origin node. */
export function dijkstraReachable(graph: Graph, limit: number): Array<RoadNode & { distance: number }> {
  const originId = graph.nodes.find((node) => node.kind === "origin")?.id ?? 0;
  const distances = new Map(graph.nodes.map((node) => [node.id, Infinity]));
  const unvisited = new Set(graph.nodes.map((node) => node.id));
  distances.set(originId, 0);

  while (unvisited.size) {
    const currentId = [...unvisited].sort((a, b) => distances.get(a)! - distances.get(b)!)[0];
    const currentDistance = distances.get(currentId)!;
    if (!Number.isFinite(currentDistance) || currentDistance > limit) break;
    unvisited.delete(currentId);
    (graph.adjacency.get(currentId) || []).forEach((edge) => {
      if (!unvisited.has(edge.id)) return;
      const candidate = currentDistance + edge.weight;
      if (candidate < distances.get(edge.id)!) distances.set(edge.id, candidate);
    });
  }

  return graph.nodes
    .map((node) => ({ ...node, distance: distances.get(node.id)! }))
    .filter((node) => node.distance <= limit);
}

/** Generic single-target Dijkstra over start + landmarks + target, used for the educational comparison card. */
export function dijkstraPath(start: LatLon & { label?: string }, target: LatLon & { name?: string; id?: string }, landmarks: Array<LatLon & { name: string }>) {
  const nodes = [start, ...landmarks, target];
  const keyOf = (node: LatLon & { name?: string; label?: string; id?: string }) => node.name || node.label || node.id || "";
  const dist = new Map(nodes.map((node) => [keyOf(node), Infinity]));
  const prev = new Map<string, string>();
  const unvisited = new Set(nodes.map(keyOf));
  const byKey = new Map(nodes.map((node) => [keyOf(node), node]));
  const startKey = keyOf(start) || "start";
  const targetKey = keyOf(target);
  dist.set(startKey, 0);

  while (unvisited.size) {
    const currentKey = [...unvisited].sort((a, b) => dist.get(a)! - dist.get(b)!)[0];
    if (currentKey === targetKey) break;
    unvisited.delete(currentKey);
    const current = byKey.get(currentKey)!;
    nodes.forEach((next) => {
      const nextKey = keyOf(next);
      if (!unvisited.has(nextKey) || nextKey === currentKey) return;
      const weight = distanceKm(current, next);
      const candidate = dist.get(currentKey)! + weight;
      if (candidate < dist.get(nextKey)!) {
        dist.set(nextKey, candidate);
        prev.set(nextKey, currentKey);
      }
    });
  }

  const path: string[] = [];
  let key: string | undefined = targetKey;
  while (key) {
    path.unshift(key);
    key = prev.get(key);
  }
  return { distance: dist.get(targetKey)!, path };
}

/** Generic single-target A* over start + landmarks + target, used for the educational comparison card. */
export function aStarPath(start: LatLon & { label?: string }, target: LatLon & { name?: string; id?: string }, landmarks: Array<LatLon & { name: string }>) {
  const nodes = [start, ...landmarks, target];
  const keyOf = (node: LatLon & { name?: string; label?: string; id?: string }) => node.name || node.label || node.id || "";
  const targetKey = keyOf(target);
  const startKey = keyOf(start);
  const open = new Set([startKey]);
  const closed = new Set<string>();
  const byKey = new Map(nodes.map((node) => [keyOf(node), node]));
  const cameFrom = new Map<string, string>();
  const g = new Map(nodes.map((node) => [keyOf(node), Infinity]));
  const f = new Map(nodes.map((node) => [keyOf(node), Infinity]));
  g.set(startKey, 0);
  f.set(startKey, distanceKm(start, target));

  while (open.size) {
    const currentKey = [...open].sort((a, b) => f.get(a)! - f.get(b)!)[0];
    if (currentKey === targetKey) break;
    open.delete(currentKey);
    closed.add(currentKey);
    const current = byKey.get(currentKey)!;
    nodes.forEach((next) => {
      const nextKey = keyOf(next);
      if (nextKey === currentKey) return;
      const candidate = g.get(currentKey)! + distanceKm(current, next);
      if (candidate < g.get(nextKey)!) {
        cameFrom.set(nextKey, currentKey);
        g.set(nextKey, candidate);
        f.set(nextKey, candidate + distanceKm(next, target));
        open.add(nextKey);
      }
    });
  }

  const path: string[] = [];
  let key: string | undefined = targetKey;
  while (key) {
    path.unshift(key);
    key = cameFrom.get(key);
  }
  return { distance: g.get(targetKey)!, path, explored: closed.size + (open.has(targetKey) ? 1 : 0) };
}
