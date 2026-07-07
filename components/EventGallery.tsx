"use client";

import { distanceKm } from "@/lib/geo";
import { eventImage } from "@/lib/render/eventImage";
import type { AppState } from "@/hooks/useAppState";

export default function EventGallery(app: AppState) {
  if (!app.showAllEvents) return null;

  const available = app.result.events
    .filter((event) => event.capacity)
    .map((event) => ({ event, distance: distanceKm(app.location, event) }))
    .sort((a, b) => a.distance - b.distance);

  return (
    <section className="panel" id="eventGalleryPanel">
      <h2>Available Munich Events</h2>
      <div className="event-gallery" id="eventGallery">
        {available.length === 0 && <p>No available events match this search.</p>}
        {available.map(({ event, distance }) => (
          <article className="gallery-card" key={event.id}>
            <button
              className="thumb"
              type="button"
              style={{ backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,.62)), url('${eventImage(event)}')` }}
              onClick={() => void app.selectEvent(event.id)}
            >
              <span>Show path</span>
            </button>
            <strong>{event.name}</strong>
            <div>
              {distance.toFixed(2)} km · ${event.cost} · {event.time}
            </div>
            <div className="tags">
              {event.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <div className="segmented">
              <button type="button" onClick={() => app.setFeedbackForEvent(event.id, 6)}>
                Like
              </button>
              <button type="button" onClick={() => app.setFeedbackForEvent(event.id, -8)}>
                Dislike
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
