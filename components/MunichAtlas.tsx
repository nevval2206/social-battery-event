"use client";

import { useMemo } from "react";
import RecommendationCard from "@/components/RecommendationCard";
import type { AppState } from "@/hooks/useAppState";

export default function MunichAtlas(app: AppState) {
  const stats = useMemo(() => {
    const { result } = app;
    const top = result.ranked[0];
    const selected = app.selectedEventId ? app.events.find((event) => event.id === app.selectedEventId) : null;
    const target = selected || top?.event;
    const queryLabel = app.searchQuery ? `"${app.searchQuery}"` : "all Munich events";
    const routeAnalysis = app.routeAnalysis;
    const topComponents = top
      ? Object.entries(top.scoring.components)
          .filter(([, value]) => Math.abs(value) > 0.05)
          .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
          .slice(0, 5)
      : [];
    const maxComponent = Math.max(1, ...topComponents.map(([, value]) => Math.abs(value)));
    const tagCounts = new Map<string, number>();
    result.events.forEach((event) => event.tags.forEach((tag) => tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)));
    const tagBars = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxTag = Math.max(1, ...tagBars.map(([, count]) => count));
    const rejectCounts = new Map<string, number>();
    result.rejected.forEach((item) => item.why.forEach((reason) => rejectCounts.set(reason, (rejectCounts.get(reason) || 0) + 1)));
    const rejectBars = [...rejectCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    return { top, target, queryLabel, routeAnalysis, topComponents, maxComponent, tagBars, maxTag, rejectBars };
  }, [app.result, app.selectedEventId, app.events, app.searchQuery, app.routeAnalysis]);

  const { result } = app;
  const { top, target, queryLabel, routeAnalysis, topComponents, maxComponent, tagBars, maxTag, rejectBars } = stats;

  return (
    <div className="munich-atlas" id="munichAtlas">
      <div className="atlas-insights">
        <div className="insight-card">
          <span>Live search state</span>
          <b>{result.searchCount}</b>
          <span>{queryLabel} matched before hard-constraint filtering.</span>
        </div>
        <div className="insight-card">
          <span>Candidate funnel</span>
          <b>
            {result.searchCount} -&gt; {result.candidateCount} -&gt; {result.validCount}
          </b>
          <span>Search results become indexed candidates, then valid events after budget, time, radius, group, and capacity checks.</span>
        </div>
        <div className="insight-card">
          <span>Best recommendation</span>
          <b>{top ? `${top.scoring.total}%` : "0%"}</b>
          <span>
            {top
              ? `${top.event.name} fits ${top.scoring.matches.length || "new"} interest match${top.scoring.matches.length === 1 ? "" : "es"}.`
              : "No valid event under the current filters."}
          </span>
        </div>
        <div className="insight-card">
          <span>Route graph</span>
          <b>{routeAnalysis ? `${routeAnalysis.visitedCount}/${routeAnalysis.nodeCount}` : "0"}</b>
          <span>{routeAnalysis ? `${routeAnalysis.algorithm} visited route nodes on the selected path.` : "Select an event to analyze route nodes."}</span>
        </div>
      </div>

      <div className="atlas-card feature atlas-summary">
        <svg viewBox="0 0 320 92" role="img" aria-label="Munich route sketch">
          <path
            d="M18 66 C76 18 114 82 168 42 S258 26 302 58"
            fill="none"
            stroke="#8fc7e8"
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray="8 8"
          />
          <path d="M28 70 C88 42 126 76 176 48 S246 36 292 54" fill="none" stroke="#37b77a" strokeWidth={6} strokeLinecap="round" />
          <circle cx={28} cy={70} r={10} fill="#f0c95d" />
          <circle cx={292} cy={54} r={12} fill="#f3a39a" />
          <path d="M138 63h34v-8h-5V38l-12-10-12 10v17h-5z" fill="#f0c95d" opacity={0.9} />
          <text x={160} y={86} textAnchor="middle" fill="#f6f0e7" fontSize={11}>
            {result.validCount} valid of {result.searchCount}
          </text>
        </svg>
        <b>Top recommendations for {queryLabel}</b>
        <div className="score">{result.ranked.length}</div>
        <span>
          {target
            ? `Best route focus: ${target.name}. Radius is ${app.radiusKm.toFixed(0)} km.`
            : "No available events match the current search, budget, time, radius, and group filters."}
        </span>
        <div>
          <span className="reason">{result.candidateCount} indexed candidates</span>
          <span className="reason">{result.rejected.length} filtered out</span>
          <span className="reason">{app.showAllEvents ? "all pins visible" : "top pins visible"}</span>
        </div>
      </div>

      {result.ranked.length ? (
        result.ranked.slice(0, 3).map((item, index) => <RecommendationCard key={item.event.id} item={item} index={index} app={app} />)
      ) : (
        <div className="atlas-card">
          <b>No recommendations yet</b>
          <span>Try widening radius, increasing budget, changing time, or clearing the search box.</span>
        </div>
      )}

      <div className="atlas-lab">
        <div className="lab-card">
          <b>Score Anatomy</b>
          <small>{top ? `Why ${top.event.name} is ranked first.` : "No score breakdown yet."}</small>
          {topComponents.length ? (
            topComponents.map(([name, value]) => (
              <div className="mini-row" key={name}>
                <span>{name}</span>
                <div className="bar">
                  <i style={{ ["--w" as string]: `${Math.min(100, (Math.abs(value) / maxComponent) * 100)}%` }} />
                </div>
                <span>{value.toFixed(1)}</span>
              </div>
            ))
          ) : (
            <small>Change filters until at least one valid recommendation appears.</small>
          )}
        </div>
        <div className="lab-card">
          <b>Munich Event Mix</b>
          <small>Tag frequency inside the current search result.</small>
          <div className="spark-grid">
            {tagBars.map(([tag, count]) => (
              <div key={tag} title={`${tag}: ${count}`} className="spark-bar" style={{ height: `${Math.max(14, (count / maxTag) * 76)}px` }} />
            ))}
          </div>
          <small>{tagBars.length ? tagBars.map(([tag, count]) => `${tag} ${count}`).join(" · ") : "No tags in the current result."}</small>
        </div>
        <div className="lab-card">
          <b>Filter Pressure</b>
          <small>Which hard constraints remove the most events.</small>
          {rejectBars.length ? (
            rejectBars.map(([reason, count]) => (
              <div className="mini-row" key={reason}>
                <span>{reason}</span>
                <div className="bar">
                  <i style={{ ["--w" as string]: `${Math.min(100, (count / Math.max(1, result.rejected.length)) * 100)}%` }} />
                </div>
                <span>{count}</span>
              </div>
            ))
          ) : (
            <small>No rejected events with the current filters.</small>
          )}
        </div>
        <div className="lab-card">
          <b>Route Algorithm</b>
          <small>{routeAnalysis ? routeAnalysis.reason : "Select an event to run A* on the route graph."}</small>
          <div className="algo-race">
            {[
              ["Nodes", routeAnalysis?.nodeCount || 0],
              ["Visited", routeAnalysis?.visitedCount || 0],
              ["Path", routeAnalysis?.path?.length || 0],
              ["Checkpoints", routeAnalysis ? Math.floor((routeAnalysis.totalKm * 1000) / 500) : 0],
            ].map(([name, value]) => (
              <span key={name as string}>
                <em>{name}</em>
                <div className="bar">
                  <i style={{ ["--w" as string]: `${Math.max(8, (Number(value) / Math.max(1, routeAnalysis?.nodeCount || 1)) * 100)}%` }} />
                </div>
              </span>
            ))}
          </div>
          <small>{routeAnalysis ? `Current mode: ${routeAnalysis.algorithm}.` : "No route target available."}</small>
        </div>
      </div>
    </div>
  );
}
