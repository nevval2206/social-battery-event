export function HashVisual({ entries, color }: { entries: Array<[string, number]>; color: string }) {
  return (
    <svg viewBox="0 0 260 126" className="mini-visual" role="img" aria-label="Hash index visual">
      <rect x={0} y={0} width={260} height={126} fill="#f8faf8" />
      <text x={20} y={20} fill="#5b676d" fontSize={10} fontWeight={800}>
        index key
      </text>
      <text x={150} y={20} fill="#5b676d" fontSize={10} fontWeight={800}>
        matching events
      </text>
      {entries.map(([key, size], index) => {
        const y = 31 + index * 22;
        return (
          <g key={key}>
            <rect x={20} y={y} width={80} height={18} rx={4} fill="#ffffff" stroke="#dfe7df" />
            <text x={60} y={y + 13} textAnchor="middle" fill="#1f2422" fontSize={10}>
              {String(key).slice(0, 10)}
            </text>
            <line x1={105} y1={y + 9} x2={140} y2={y + 9} stroke={color} strokeWidth={2} />
            <rect x={146} y={y} width={Math.min(86, 24 + size * 10)} height={18} rx={4} fill={color} opacity={0.86} />
            <text x={156} y={y + 13} fill="#101412" fontSize={10}>
              {size} events
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function ComplexityVisual({ stages }: { stages: Array<{ t: string; h: number; c: string }> }) {
  return (
    <svg viewBox="0 0 260 126" className="mini-visual" role="img" aria-label="Complexity pipeline visual">
      <rect x={0} y={0} width={260} height={126} fill="#f8faf8" />
      <line x1={22} y1={96} x2={238} y2={96} stroke="#cfd8cf" />
      {stages.map((stage, index) => (
        <g key={stage.t}>
          <rect x={22 + index * 58} y={96 - stage.h} width={42} height={stage.h} rx={5} fill={stage.c} opacity={0.9} />
          <text x={43 + index * 58} y={114} textAnchor="middle" fill="#1f2422" fontSize={10} fontWeight={800}>
            {stage.t}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function SetVisual() {
  return (
    <svg viewBox="0 0 260 126" className="mini-visual" role="img" aria-label="Set intersection visual">
      <rect width={260} height={126} fill="#f8faf8" />
      <circle cx={106} cy={64} r={42} fill="#37b77a" opacity={0.34} stroke="#2f8d62" strokeWidth={2} />
      <circle cx={154} cy={64} r={42} fill="#f0c95d" opacity={0.34} stroke="#b28b20" strokeWidth={2} />
      <text x={86} y={33} fill="#1f2422" fontSize={11} fontWeight={800}>
        user
      </text>
      <text x={168} y={33} fill="#1f2422" fontSize={11} fontWeight={800}>
        event
      </text>
      <rect x={112} y={54} width={36} height={20} rx={4} fill="#ffffff" stroke="#9aa7a0" />
      <text x={130} y={68} textAnchor="middle" fontSize={11} fontWeight={800}>
        match
      </text>
    </svg>
  );
}

export function HeapVisual() {
  return (
    <svg viewBox="0 0 260 126" className="mini-visual" role="img" aria-label="Heap visual">
      <rect width={260} height={126} fill="#f8faf8" />
      <line x1={130} y1={38} x2={86} y2={80} stroke="#9aa7a0" strokeWidth={2} />
      <line x1={130} y1={38} x2={174} y2={80} stroke="#9aa7a0" strokeWidth={2} />
      <rect x={104} y={18} width={52} height={28} rx={6} fill="#f0c95d" opacity={0.92} />
      <rect x={60} y={74} width={52} height={28} rx={6} fill="#d8e8f4" />
      <rect x={148} y={74} width={52} height={28} rx={6} fill="#cfe8dc" />
      <text x={130} y={36} textAnchor="middle" fontSize={11} fontWeight={900}>
        min
      </text>
      <text x={86} y={92} textAnchor="middle" fontSize={11} fontWeight={900}>
        top
      </text>
      <text x={174} y={92} textAnchor="middle" fontSize={11} fontWeight={900}>
        top
      </text>
    </svg>
  );
}

export function RouteNodesVisual() {
  return (
    <svg viewBox="0 0 260 126" className="mini-visual" role="img" aria-label="Route graph nodes visual">
      <rect width={260} height={126} fill="#f8faf8" />
      <path d="M28 86 C76 36 126 92 174 48 S226 58 236 28" fill="none" stroke="#37b77a" strokeWidth={4} />
      <circle cx={28} cy={86} r={7} fill="#f0c95d" stroke="#1f2422" />
      <circle cx={76} cy={52} r={4.5} fill="#8fc7e8" />
      <circle cx={174} cy={48} r={4.5} fill="#8fc7e8" />
      <circle cx={226} cy={42} r={7} fill="#f0c95d" stroke="#1f2422" />
      <text x={28} y={105} textAnchor="middle" fontSize={10} fill="#5b676d">
        start
      </text>
      <text x={226} y={62} textAnchor="middle" fontSize={10} fill="#5b676d">
        target
      </text>
    </svg>
  );
}

export function DijkstraAstarVisual() {
  return (
    <ComplexityVisual
      stages={[
        { t: "click", h: 36, c: "#37b77a" },
        { t: "Dijkstra", h: 58, c: "#8fc7e8" },
        { t: "route", h: 46, c: "#f0c95d" },
        { t: "A*", h: 66, c: "#f3a39a" },
      ]}
    />
  );
}
