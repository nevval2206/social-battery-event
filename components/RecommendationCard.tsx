"use client";

import { eventImage } from "@/lib/render/eventImage";
import type { AppState } from "@/hooks/useAppState";
import type { RankedEvent } from "@/types";

export default function RecommendationCard({ item, index, app }: { item: RankedEvent; index: number; app: AppState }) {
  const scoreValue = item.scoring.total;
  const scoreParts = Object.entries(item.scoring.components)
    .filter(([, value]) => Math.abs(value) > 0.05)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 5);
  const reasonList = [
    item.scoring.matches.length ? `matches ${item.scoring.matches.join(", ")}` : "new interest area",
    item.event.tags.includes(app.mood) ? `fits mood: ${app.mood}` : `${item.event.energy} energy`,
    `${item.scoring.distance.toFixed(1)} km away`,
    `$${app.budget - item.event.cost} left`,
  ];
  return (
    <article className="event-card">
      <button
        className="thumb"
        type="button"
        style={{ backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,.62)), url('${eventImage(item.event)}')` }}
        onClick={() => void app.selectEvent(item.event.id)}
      >
        <span>Show route</span>
      </button>
      <div className="rank">{index + 1}</div>
      <div>
        <strong>{item.event.name}</strong>
        <div className="score">{scoreValue}%</div>
      </div>
      <div className="bar" aria-label="score">
        <i style={{ ["--w" as string]: `${Math.min(100, scoreValue)}%` }} />
      </div>
      <div className="tags">
        {item.event.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
      <div>
        {reasonList.map((reason) => (
          <span className="reason" key={reason}>
            {reason}
          </span>
        ))}
      </div>
      <div>
        {scoreParts.map(([name, value]) => (
          <span className="reason" key={name}>
            {name} +{value.toFixed(1)}
          </span>
        ))}
      </div>
      <p>Score is normalized to an integer percentage from 0 to 100.</p>
      <div className="segmented">
        <button type="button" onClick={() => app.setFeedbackForEvent(item.event.id, 6)}>
          Like
        </button>
        <button type="button" onClick={() => app.setFeedbackForEvent(item.event.id, -8)}>
          Dislike
        </button>
      </div>
    </article>
  );
}
