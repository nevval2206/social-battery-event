import { distanceKm } from "@/lib/geo";
import type { LatLon } from "@/types";

export function routeDistanceFromPoints(points: LatLon[]): number {
  return points.slice(1).reduce((sum, point, index) => sum + distanceKm(points[index], point), 0);
}

export function ensureExactRouteEndpoints(start: LatLon, target: LatLon, points: LatLon[]): LatLon[] {
  const route = Array.isArray(points) ? points.slice() : [];
  if (!route.length) return [{ lat: start.lat, lon: start.lon }, { lat: target.lat, lon: target.lon }];
  if (distanceKm(route[0], start) > 0.02) route.unshift({ lat: start.lat, lon: start.lon });
  if (distanceKm(route[route.length - 1], target) > 0.02) route.push({ lat: target.lat, lon: target.lon });
  return route;
}

export function pointAtRouteDistance(points: LatLon[], targetKm: number): LatLon | null {
  if (!points.length) return null;
  if (targetKm <= 0) return points[0];
  let travelled = 0;
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1];
    const end = points[index];
    const segmentKm = distanceKm(start, end);
    if (travelled + segmentKm >= targetKm) {
      const ratio = segmentKm ? (targetKm - travelled) / segmentKm : 0;
      return {
        lat: start.lat + (end.lat - start.lat) * ratio,
        lon: start.lon + (end.lon - start.lon) * ratio,
      };
    }
    travelled += segmentKm;
  }
  return points[points.length - 1];
}

export interface SampledRouteNode extends LatLon {
  distanceKm: number;
}

export function sampleRouteNodes(routePoints: LatLon[], intervalMeters = 60): SampledRouteNode[] {
  if (routePoints.length < 2) return [];
  const sampled: SampledRouteNode[] = [];
  const pushPoint = (point: LatLon, distanceKmValue: number) => {
    const last = sampled[sampled.length - 1];
    if (last && distanceKm(last, point) < 0.006 && Math.abs(last.distanceKm - distanceKmValue) < 0.012) return;
    sampled.push({ ...point, distanceKm: distanceKmValue });
  };

  let travelledKm = 0;
  pushPoint(routePoints[0], 0);
  let nextSampleKm = intervalMeters / 1000;

  for (let index = 1; index < routePoints.length; index += 1) {
    const start = routePoints[index - 1];
    const end = routePoints[index];
    const segmentKm = distanceKm(start, end);
    if (!segmentKm) continue;

    while (nextSampleKm < travelledKm + segmentKm) {
      const ratio = (nextSampleKm - travelledKm) / segmentKm;
      const point = { lat: start.lat + (end.lat - start.lat) * ratio, lon: start.lon + (end.lon - start.lon) * ratio };
      pushPoint(point, nextSampleKm);
      nextSampleKm += intervalMeters / 1000;
    }

    travelledKm += segmentKm;
    pushPoint(end, travelledKm);
  }

  return sampled;
}

export function formatRouteDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(km >= 10 ? 0 : 1)} km`;
}
