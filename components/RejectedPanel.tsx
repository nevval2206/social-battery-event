"use client";

import type { AppState } from "@/hooks/useAppState";

export default function RejectedPanel({ result }: Pick<AppState, "result">) {
  if (!result.rejected.length) return null;
  return (
    <section className="panel" id="rejectionPanel">
      <div className="rejected" id="rejected">
        <h2>Filtered Out By Hard Constraints</h2>
        {result.rejected.slice(0, 8).map((item) => (
          <div className="reject" key={item.event.id}>
            <strong>{item.event.name}</strong>
            <br />
            {item.why.join(", ")}
          </div>
        ))}
      </div>
    </section>
  );
}
