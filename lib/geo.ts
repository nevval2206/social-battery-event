import { WALKING_MPS } from "@/lib/constants";
import type { LatLon } from "@/types";

export function toRad(value: number): number {
  return (value * Math.PI) / 180;
}

export function distanceKm(a: LatLon, b: LatLon): number {
  const earth = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earth * Math.asin(Math.sqrt(h));
}

export function roadSeconds(a: LatLon, b: LatLon): number {
  return (distanceKm(a, b) * 1000) / WALKING_MPS;
}

export function isInsideBounds(point: LatLon, bounds: [[number, number], [number, number]]): boolean {
  return (
    point.lat >= bounds[0][0] &&
    point.lat <= bounds[1][0] &&
    point.lon >= bounds[0][1] &&
    point.lon <= bounds[1][1]
  );
}

export function spatialHash<T extends LatLon & { id: string }>(eventsToIndex: T[], cellSizeKm = 2): Map<string, string[]> {
  const grid = new Map<string, string[]>();
  const kmPerLat = 111;
  eventsToIndex.forEach((event) => {
    const kmPerLon = 111 * Math.cos(toRad(event.lat));
    const x = Math.floor((event.lon * kmPerLon) / cellSizeKm);
    const y = Math.floor((event.lat * kmPerLat) / cellSizeKm);
    const key = `${x}:${y}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key)!.push(event.id);
  });
  return grid;
}
