import type { NamedLocation } from "@/types";

export const ENERGY_SCORE: Record<string, number> = { low: 25, medium: 55, high: 90 };
export const WALKING_MPS = 1.4;
export const GROUPS = ["solo", "small", "medium", "large"] as const;
export const INTERESTS = [
  "music", "art", "food", "books", "games", "film", "museum", "theatre",
  "outdoor", "indoor", "creative", "sports", "language", "photography",
] as const;

export const DEFAULT_LOCATION: NamedLocation = { lat: 48.137154, lon: 11.576124, label: "Munich city center" };
export const BAVARIA_BOUNDS: [[number, number], [number, number]] = [[47.2, 8.8], [50.7, 13.9]];
export const MUNICH_VIEW_BOUNDS: [[number, number], [number, number]] = [[48.06, 11.36], [48.24, 11.75]];

export const DIJKSTRA_TIME_LIMIT_SECONDS = 300;
