import type { NamedLocation } from "@/types";
import { DEFAULT_LOCATION } from "@/lib/constants";

export const MANUAL_LOCATIONS: Record<string, NamedLocation> = {
  munich: DEFAULT_LOCATION,
  marienplatz: { lat: 48.1372, lon: 11.5755, label: "Marienplatz" },
  schwabing: { lat: 48.1620, lon: 11.5868, label: "Schwabing" },
  gasteig: { lat: 48.1310, lon: 11.5914, label: "Gasteig" },
  olympiapark: { lat: 48.1755, lon: 11.5518, label: "Olympiapark" },
  nymphenburg: { lat: 48.1583, lon: 11.5033, label: "Nymphenburg" },
  maxvorstadt: { lat: 48.1511, lon: 11.5678, label: "Maxvorstadt" },
  haidhausen: { lat: 48.1307, lon: 11.5984, label: "Haidhausen" },
  westpark: { lat: 48.1223, lon: 11.5287, label: "Westpark" },
};

export function echoLocationFor(label: string): NamedLocation {
  return MANUAL_LOCATIONS[String(label || "").toLowerCase()] || DEFAULT_LOCATION;
}

export function defaultEchoFriends() {
  return [
    { name: "Friend A", location: "Schwabing", social_battery: 35, budget: 20, interests: "art, books, calm", walking_tolerance: 25 },
    { name: "Friend B", location: "Maxvorstadt", social_battery: 55, budget: 25, interests: "music, food, social", walking_tolerance: 30 },
    { name: "Friend C", location: "Haidhausen", social_battery: 42, budget: 15, interests: "books, indoor, creative", walking_tolerance: 20 },
  ];
}
