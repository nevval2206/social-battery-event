"use client";

import { MANUAL_LOCATIONS } from "@/lib/data/manualLocations";
import { formatEchoMinutes } from "@/lib/echo";
import type { AppState } from "@/hooks/useAppState";

export default function EchoPlanner(app: AppState) {
  const locations = Object.keys(MANUAL_LOCATIONS).sort();
  const best = app.echoResult.best;

  const explanation: string[] = [];
  if (best) {
    if (best.score.interestHarmony >= 70) explanation.push("The plan covers the group's shared interests.");
    if (best.score.batteryFit >= 70) explanation.push("The event energy matches the group's social battery.");
    if (best.score.budgetFit >= 70) explanation.push("The cost fits the group's budget range.");
    if (best.fairness_gap <= 10) explanation.push("The meeting point is fair across friends.");
    if (best.time_comfort.score >= 70) explanation.push("The total plan length stays comfortable.");
  }

  return (
    <section className="echo-panel" id="echoPlannerPanel" aria-live="polite">
      <div className="echo-head">
        <div>
          <h2>ECHO Group Planner</h2>
          <p>Plan a meetup for 2 to 4 friends with a custom group-aware score.</p>
        </div>
        <div className="segmented echo-actions">
          <button type="button" onClick={app.addEchoFriend}>
            Add Friend
          </button>
          <button type="button" onClick={() => app.removeEchoFriend()}>
            Remove Friend
          </button>
        </div>
      </div>

      <div id="echoFriends" className="echo-friends">
        {app.echoFriends.map((friend, index) => (
          <article className="echo-friend" key={index}>
            <div className="echo-friend-head">
              <span>Friend {index + 1}</span>
              <button type="button" onClick={() => app.removeEchoFriend(index)}>
                Remove
              </button>
            </div>
            <div className="echo-friend-grid">
              <label>
                Name
                <input type="text" value={friend.name} onChange={(event) => app.updateEchoFriend(index, "name", event.target.value)} />
              </label>
              <label>
                Location
                <select value={friend.location.toLowerCase()} onChange={(event) => app.updateEchoFriend(index, "location", event.target.value)}>
                  {locations.map((location) => (
                    <option key={location} value={location}>
                      {MANUAL_LOCATIONS[location].label || location}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Social battery
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={friend.social_battery}
                  onChange={(event) => app.updateEchoFriend(index, "social_battery", event.target.value)}
                />
              </label>
              <label>
                Budget
                <input type="number" min={0} max={100} value={friend.budget} onChange={(event) => app.updateEchoFriend(index, "budget", event.target.value)} />
              </label>
              <label>
                Interests
                <input
                  type="text"
                  placeholder="art, books, calm"
                  value={friend.interests}
                  onChange={(event) => app.updateEchoFriend(index, "interests", event.target.value)}
                />
              </label>
              <label>
                Walking tolerance
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={friend.walking_tolerance}
                  onChange={(event) => app.updateEchoFriend(index, "walking_tolerance", event.target.value)}
                />
              </label>
            </div>
          </article>
        ))}
      </div>

      <div className="echo-result" id="echoResult">
        {!best ? (
          <>
            <strong>No ECHO plan yet.</strong>
            <div>Adjust friend inputs or event data to generate a group plan.</div>
          </>
        ) : (
          <>
            <strong>Best Group Plan by ECHO</strong>
            <div className="echo-metrics">
              <div className="echo-metric">
                <span>ECHO score</span>
                <b>{Math.round(best.score.total)}/100</b>
              </div>
              <div className="echo-metric">
                <span>Meeting point</span>
                <b>{best.meeting_point.name}</b>
              </div>
              <div className="echo-metric">
                <span>Recommended event</span>
                <b>{best.main_event.name}</b>
              </div>
              <div className="echo-metric">
                <span>Fairness gap</span>
                <b>{formatEchoMinutes(best.fairness_gap)}</b>
              </div>
            </div>
            <div className="echo-sequence">
              {best.sequence.map((item) => (
                <div className="echo-sequence-item" key={item.event_id}>
                  {item.name} · {item.planning_type}
                </div>
              ))}
            </div>
            <div>
              <strong>Friend travel</strong>
              <br />
              {Object.entries(best.friend_travel_times).map(([name, time]) => (
                <span key={name}>
                  {name}: {formatEchoMinutes(time)}
                  <br />
                </span>
              ))}
            </div>
            <div>
              <strong>Why this plan</strong>
              <br />
              {(explanation.length ? explanation : ["Balanced across interests, battery, fairness, budget, and time."]).map((reason) => (
                <span key={reason}>
                  • {reason}
                  <br />
                </span>
              ))}
            </div>
            <div className="echo-metrics">
              <div className="echo-metric">
                <span>Average travel</span>
                <b>{formatEchoMinutes(best.average_travel_time)}</b>
              </div>
              <div className="echo-metric">
                <span>Interest harmony</span>
                <b>{Math.round(best.score.interestHarmony)}/100</b>
              </div>
              <div className="echo-metric">
                <span>Battery fit</span>
                <b>{Math.round(best.score.batteryFit)}/100</b>
              </div>
              <div className="echo-metric">
                <span>Budget fit</span>
                <b>{Math.round(best.score.budgetFit)}/100</b>
              </div>
              <div className="echo-metric">
                <span>Time comfort</span>
                <b>{Math.round(best.time_comfort.score)}/100</b>
              </div>
              <div className="echo-metric">
                <span>Total time</span>
                <b>{formatEchoMinutes(best.total_minutes)}</b>
              </div>
            </div>
            <div className="status">Harmony pruning kept {app.echoResult.plans.length} balanced plans.</div>
          </>
        )}
      </div>
    </section>
  );
}
