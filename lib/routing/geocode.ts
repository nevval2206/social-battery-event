import { MANUAL_LOCATIONS } from "@/lib/data/manualLocations";
import { isInsideBounds } from "@/lib/geo";
import { BAVARIA_BOUNDS, DEFAULT_LOCATION } from "@/lib/constants";
import type { NamedLocation } from "@/types";

export interface LocationLookupResult {
  location: NamedLocation;
  status: string;
}

export async function resolveTypedLocation(rawQuery: string): Promise<LocationLookupResult> {
  const query = rawQuery.trim().toLowerCase();
  if (!query) throw new Error("Type a Munich location first.");

  const known = MANUAL_LOCATIONS[query] || MANUAL_LOCATIONS[query.replaceAll(" ", "")];
  if (known) {
    return { location: known, status: `Using typed location: ${known.label}.` };
  }

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(`${query}, Munich, Germany`)}`,
  );
  if (!response.ok) throw new Error("geocoder failed");
  const data = await response.json();
  if (!data.length) throw new Error("no result");

  let location: NamedLocation = {
    lat: Number(data[0].lat),
    lon: Number(data[0].lon),
    label: String(data[0].display_name).split(",")[0],
  };
  let status = `Using typed location: ${location.label}.`;
  if (!isInsideBounds(location, BAVARIA_BOUNDS)) {
    location = DEFAULT_LOCATION;
    status = "That lookup is outside Bavaria, so the demo stayed centered on Munich.";
  }
  return { location, status };
}
