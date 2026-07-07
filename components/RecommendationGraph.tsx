"use client";

import type { AppState } from "@/hooks/useAppState";

export default function RecommendationGraph(app: AppState) {
  const interests = [...app.interests].slice(0, 5);
  const ranked = app.result.ranked.slice(0, 3);
  const userNode = { id: "User profile", x: 110, y: 215 };
  const interestNodes = interests.map((interest, index) => ({ id: interest, x: 350, y: 90 + index * 62 }));
  const eventNodes = ranked.map((item, index) => ({ id: item.event.name, item, x: 705, y: 120 + index * 92 }));

  return (
    <section className="panel">
      <h2>Recommendation Graph</h2>
      <p className="map-subtitle">
        Unweighted explanation graph: user profile -&gt; selected interests -&gt; recommended events. It shows the relationship behind the
        recommendation, not a road network.
      </p>
      <div className="graph-wrap">
        <svg id="graphSvg" viewBox="0 0 900 430" role="img" aria-label="User interest event graph">
          <rect width={900} height={430} fill="#f8faf8" />
          <text x={34} y={38} fill="#1f2422" fontSize={15} fontWeight={800}>
            Unweighted recommendation graph
          </text>
          <text x={34} y={62} fill="#5b676d" fontSize={13}>
            Edges mean &quot;connected by selected interest&quot;, not distance or score.
          </text>
          <text x={110} y={78} fill="#5b676d" fontSize={12} textAnchor="middle">
            Profile
          </text>
          <text x={350} y={78} fill="#5b676d" fontSize={12} textAnchor="middle">
            Interests
          </text>
          <text x={705} y={78} fill="#5b676d" fontSize={12} textAnchor="middle">
            Recommendations
          </text>

          {interestNodes.map((node) => (
            <line
              key={`user-${node.id}`}
              x1={userNode.x + 64}
              y1={userNode.y}
              x2={node.x - 56}
              y2={node.y}
              stroke="#9aa7a0"
              strokeWidth={1.6}
              opacity={0.76}
            />
          ))}
          {eventNodes.flatMap((eventNode) =>
            interestNodes
              .filter((interestNode) => eventNode.item.event.tags.includes(interestNode.id))
              .map((interestNode) => (
                <line
                  key={`${interestNode.id}-${eventNode.id}`}
                  x1={interestNode.x + 56}
                  y1={interestNode.y}
                  x2={eventNode.x - 76}
                  y2={eventNode.y}
                  stroke="#37b77a"
                  strokeWidth={2.4}
                  opacity={0.74}
                />
              )),
          )}

          {[
            { ...userNode, color: "#f6f0e7", stroke: "#c79627", item: null },
            ...interestNodes.map((node) => ({ ...node, color: "#eef6f0", stroke: "#37b77a", item: null })),
            ...eventNodes.map((node) => ({ ...node, color: "#f4f8fb", stroke: "#4679b8" })),
          ].map((node) => (
            <g key={node.id}>
              <rect
                x={node.x - (node.item ? 78 : 58)}
                y={node.y - 22}
                width={node.item ? 156 : 116}
                height={44}
                rx={8}
                fill={node.color}
                stroke={node.stroke}
                strokeWidth={1.6}
              />
              <text x={node.x} y={node.y - 2} textAnchor="middle" fontSize={node.item ? 10.5 : 12} fontWeight={800} fill="#1f2422">
                {node.id.length > 22 ? `${node.id.slice(0, 21)}.` : node.id}
              </text>
              {node.item && (
                <text x={node.x} y={node.y + 15} textAnchor="middle" fontSize={11} fill="#5b676d">
                  {node.item.scoring.total}% match
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}
