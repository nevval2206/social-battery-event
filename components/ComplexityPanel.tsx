"use client";

import ConceptCard from "@/components/ConceptCard";
import { ComplexityVisual } from "@/components/ConceptVisuals";
import type { AppState } from "@/hooks/useAppState";

export default function ComplexityPanel({ result }: Pick<AppState, "result">) {
  const c = Math.max(result.candidateCount, 1);
  return (
    <section className="panel">
      <h2>Complexity Breakdown</h2>
      <div className="steps" id="complexityPanel">
        <ConceptCard
          title="Build indexes"
          summary="O(n * t)"
          visual={
            <ComplexityVisual
              stages={[
                { t: "n*t", h: 58, c: "#37b77a" },
                { t: "time", h: 32, c: "#8fc7e8" },
                { t: "group", h: 34, c: "#8fc7e8" },
                { t: "tags", h: 44, c: "#f0c95d" },
              ]}
            />
          }
        >
          The app reads each event once and inserts it into hash buckets for time, group size, and every tag. With {result.searchCount}{" "}
          searched events, this is the setup cost before recommendation.
        </ConceptCard>
        <ConceptCard
          title="Hash lookup"
          summary="O(1) average bucket access"
          visual={
            <ComplexityVisual
              stages={[
                { t: "time", h: 32, c: "#8fc7e8" },
                { t: "group", h: 32, c: "#8fc7e8" },
                { t: "tag", h: 32, c: "#f0c95d" },
                { t: "avg O(1)", h: 24, c: "#37b77a" },
              ]}
            />
          }
        >
          Choosing evening/small/art fetches prepared sets directly. This is why the app can update while the sliders and search box
          change.
        </ConceptCard>
        <ConceptCard
          title="Set filtering"
          summary="O(c) validation"
          visual={
            <ComplexityVisual
              stages={[
                { t: "time", h: 62, c: "#8fc7e8" },
                { t: "group", h: 48, c: "#f0c95d" },
                { t: "tags", h: 36, c: "#f3a39a" },
                { t: `c=${c}`, h: 28, c: "#37b77a" },
              ]}
            />
          }
        >
          After intersecting sets, only {result.candidateCount} candidate ids need hard-constraint checks for budget, capacity, group
          comfort, time, and radius.
        </ConceptCard>
        <ConceptCard
          title="Top-k heap"
          summary="O(c log k)"
          visual={
            <ComplexityVisual
              stages={[
                { t: "score", h: 52, c: "#f3a39a" },
                { t: "push", h: 36, c: "#f0c95d" },
                { t: "pop", h: 28, c: "#8fc7e8" },
                { t: "k=6", h: 22, c: "#37b77a" },
              ]}
            />
          }
        >
          The recommender keeps only the best 6 events in a min heap instead of sorting every candidate. That is the ranking step shown
          in the top recommendation cards.
        </ConceptCard>
      </div>
    </section>
  );
}
