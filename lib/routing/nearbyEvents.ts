import { overpassFetch } from "@/lib/routing/overpass";
import type { EventRecord, LatLon } from "@/types";

function inferPoi(tags: Record<string, string>) {
  const text = Object.values(tags).join(" ").toLowerCase();
  if (/theatre|cinema|film/.test(text)) return { tags: ["film", "indoor", "calm"], group: "small", energy: "low", cost: 12 };
  if (/gallery|museum|arts|studio/.test(text)) return { tags: ["art", "creative", "calm"], group: "small", energy: "low", cost: 14 };
  if (/bar|pub|club|music/.test(text)) return { tags: ["music", "party", "social"], group: "large", energy: "high", cost: 24 };
  if (/restaurant|cafe|food/.test(text)) return { tags: ["food", "social", "indoor"], group: "small", energy: "medium", cost: 18 };
  if (/library|community/.test(text)) return { tags: ["books", "calm", "social"], group: "small", energy: "low", cost: 0 };
  return { tags: ["social", "calm"], group: "small", energy: "medium", cost: 10 };
}

function poiToEvent(element: { id?: number; tags?: Record<string, string>; lat?: number; lon?: number; center?: { lat: number; lon: number } }, index: number): EventRecord {
  const tags = element.tags || {};
  const inferred = inferPoi(tags);
  return {
    id: `OSM${element.id || index}`,
    name: tags.name || tags["addr:housename"] || `Nearby Place ${index + 1}`,
    cost: inferred.cost,
    time: inferred.energy === "high" ? "night" : "evening",
    capacity: true,
    group: inferred.group,
    tags: inferred.tags,
    energy: inferred.energy,
    lat: element.lat ?? element.center?.lat ?? 0,
    lon: element.lon ?? element.center?.lon ?? 0,
    source: "nearby",
  };
}

export function fallbackEventsNear(location: LatLon): EventRecord[] {
  const templates: Array<[string, number, number, string[], string, string, number]> = [
    ["Neighborhood Gallery Pop-Up", -0.006, 0.004, ["art", "calm", "creative"], "small", "low", 8],
    ["Acoustic Cafe Session", 0.004, -0.005, ["music", "calm", "food"], "small", "low", 12],
    ["Community Board Game Table", 0.007, 0.006, ["games", "social", "calm"], "small", "medium", 5],
    ["Late Film Club", -0.009, -0.004, ["film", "calm", "indoor"], "small", "low", 10],
    ["Street Food Meetup", 0.012, 0.002, ["food", "outdoor", "social"], "large", "high", 20],
    ["Live Music Bar", -0.012, 0.009, ["music", "party", "social"], "large", "high", 25],
  ];
  return templates.map(([name, dLat, dLon, tags, group, energy, cost], index) => ({
    id: `LOCAL${index + 1}`,
    name,
    lat: location.lat + dLat,
    lon: location.lon + dLon,
    tags,
    group,
    energy,
    cost,
    time: energy === "high" ? "night" : "evening",
    capacity: true,
    source: "generated nearby",
  }));
}

export async function loadNearbyEvents(location: LatLon, radiusKm: number): Promise<{ events: EventRecord[]; status: string; source: "nearby" | "generated nearby" }> {
  const radiusMeters = Math.round(radiusKm * 1000);
  const query = `
    [out:json][timeout:9];
    (
      node(around:${radiusMeters},${location.lat},${location.lon})["amenity"~"theatre|cinema|cafe|restaurant|bar|pub|community_centre|library"];
      node(around:${radiusMeters},${location.lat},${location.lon})["tourism"~"gallery|museum"];
      node(around:${radiusMeters},${location.lat},${location.lon})["leisure"~"dance|sports_centre"];
      way(around:${radiusMeters},${location.lat},${location.lon})["amenity"~"theatre|cinema|cafe|restaurant|bar|pub|community_centre|library"];
      way(around:${radiusMeters},${location.lat},${location.lon})["tourism"~"gallery|museum"];
    );
    out center 24;
  `;

  try {
    const elements = await overpassFetch(query);
    const nearby = elements
      .map(poiToEvent)
      .filter((event) => event.lat && event.lon && event.name)
      .slice(0, 24);
    if (!nearby.length) throw new Error("No nearby places found");
    return { events: nearby, status: `Loaded ${nearby.length} nearby places from OpenStreetMap/Overpass.`, source: "nearby" };
  } catch {
    const generated = fallbackEventsNear(location);
    return {
      events: generated,
      status: "Live lookup was unavailable, so generated fallback events are being shown near the selected location.",
      source: "generated nearby",
    };
  }
}
