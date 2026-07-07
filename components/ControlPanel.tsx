"use client";

import { GROUPS, INTERESTS } from "@/lib/constants";
import type { AppState } from "@/hooks/useAppState";

export default function ControlPanel(app: AppState) {
  const activeRadiusLabel = `${app.radiusKm.toFixed(1)} km`;
  const controlRadiusLabel = `${app.radiusKm.toFixed(0)} km`;

  return (
    <section className="controls" aria-label="User preferences">
      <div className="control-head">
        <div className="control-kicker">Search console</div>
        <h2>Recommendation Controls</h2>
        <p>Tune the profile and the map rebuilds the indexes, scores, routes, and diagrams instantly.</p>
      </div>
      <div className="control-stats">
        <div className="control-stat">
          <b>{controlRadiusLabel}</b>
          <span>active radius</span>
        </div>
        <div className="control-stat">
          <b>{app.showAllEvents ? "all" : "top"}</b>
          <span>map layer</span>
        </div>
      </div>

      <label>
        Search events
        <input
          type="search"
          list="eventSuggestions"
          placeholder="Try art, jazz, museum, night, free"
          value={app.searchQuery}
          onChange={(event) => app.setSearchQuery(event.target.value)}
        />
        <datalist id="eventSuggestions">
          {Array.from(new Set(app.events.flatMap((event) => [event.name, ...event.tags, event.time, event.group, event.energy]))).slice(0, 12).map((word) => (
            <option key={word} value={word} />
          ))}
        </datalist>
      </label>

      <label>
        Social battery: <span>{app.battery}</span>
        <input type="range" min={0} max={100} value={app.battery} onChange={(event) => app.setBattery(Number(event.target.value))} />
      </label>

      <label>
        Budget
        <input type="number" min={0} max={80} value={app.budget} onChange={(event) => app.setBudget(Number(event.target.value))} />
      </label>

      <label>
        Search radius: <span>{activeRadiusLabel}</span>
        <input type="range" min={1} max={40} step={1} value={app.radiusKm} onChange={(event) => app.setRadiusKm(Number(event.target.value))} />
      </label>

      <label>
        Manual location
        <input
          type="search"
          placeholder="Type Munich, Schwabing, Gasteig..."
          value={app.manualLocationInput}
          onChange={(event) => app.setManualLocationInput(event.target.value)}
        />
      </label>

      <label>
        Available time
        <select value={app.time} onChange={(event) => app.setTime(event.target.value)}>
          {["morning", "afternoon", "evening", "night"].map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>

      <label>
        Mood
        <select value={app.mood} onChange={(event) => app.setMood(event.target.value)}>
          {["calm", "social", "creative", "focused", "curious", "cozy", "active", "party"].map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>

      <label>Comfortable group size</label>
      <div className="segmented">
        {GROUPS.map((option) => (
          <button key={option} type="button" aria-pressed={app.group === option} onClick={() => app.setGroup(option)}>
            {option}
          </button>
        ))}
      </div>

      <label>Interests</label>
      <div className="segmented">
        {INTERESTS.map((interest) => (
          <button key={interest} type="button" aria-pressed={app.interests.has(interest)} onClick={() => app.toggleInterest(interest)}>
            {interest}
          </button>
        ))}
      </div>

      <button className="primary" type="button" onClick={app.useCurrentLocation}>
        Allow Current Location
      </button>
      <button type="button" onClick={() => void app.useTypedLocation()}>
        Use Typed Location
      </button>
      <button type="button" onClick={() => void app.importMoreEvents()}>
        Import More Munich Events
      </button>
      <button type="button" onClick={() => app.setShowAllEvents(!app.showAllEvents)}>
        {app.showAllEvents ? "Show Top Events" : "Show All Events"}
      </button>
      <div className="status">{app.locationStatus}</div>
    </section>
  );
}
