"use client";

import { distanceKm } from "@/lib/geo";
import { eventImage } from "@/lib/render/eventImage";
import type { AppState } from "@/hooks/useAppState";

export default function NearbyList(app: AppState) {
  const rankedIds = new Set(app.result.ranked.map((item) => item.event.id));
  const dijkstraOrigin = app.selectedDijkstraPoint || app.location;
  const sourceEvents = app.nearbySearch
    ? app.nearbySearch.reachable.filter((node) => node.kind === "event" && node.event).map((node) => node.event!)
    : app.showAllEvents
      ? app.result.events
      : app.result.ranked.map((item) => item.event);

  const sorted = sourceEvents
    .map((event) => ({ event, distance: distanceKm(dijkstraOrigin, event) }))
    .filter((item) => item.event.capacity)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 32);

  return (
    <div className="nearby-list" id="nearbyList">
      {sorted.length === 0 && <p>No mapped events match the current filters.</p>}
      {sorted.map(({ event, distance }) => (
        <div className="nearby-item" key={event.id}>
          <button
            className="thumb"
            type="button"
            style={{ backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,.62)), url('${eventImage(event)}')` }}
            onClick={() => void app.selectEvent(event.id)}
          >
            <span>{app.nearbySearch ? "Reachable" : rankedIds.has(event.id) ? "Recommended route" : "Show route"}</span>
          </button>
          <strong>
            {app.nearbySearch ? "Reachable: " : rankedIds.has(event.id) ? "Recommended: " : ""}
            {event.name}
          </strong>
          <br />
          {distance.toFixed(2)} km · ${event.cost} · {event.energy} energy
          <br />
          <span style={{ color: "#5b676d" }}>{event.tags.join(", ")}</span>
        </div>
      ))}
    </div>
  );
}
