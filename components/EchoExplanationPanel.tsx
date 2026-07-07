export default function EchoExplanationPanel() {
  return (
    <section className="panel">
      <h2>ECHO Algorithm Explanation</h2>
      <p className="map-subtitle">
        ECHO is a custom heuristic optimizer for group meetup planning. It balances battery, fairness, interests, budget, time, and
        meeting point quality. Dijkstra and A* stay as supporting tools for travel estimation and route display, not as the main
        decision layer.
      </p>
      <div className="steps">
        <article className="concept-card">
          <strong>Why ECHO exists</strong>
          <div className="concept-more">
            We wanted to go beyond standard textbook algorithms. Therefore, we designed our own project-specific algorithm called ECHO,
            which stands for Energy-Conscious Harmony Optimizer. ECHO is designed for group event planning. It does not only ask which
            event is closest or highest rated. It calculates how fair the meeting point is for all friends, how well the event matches
            the group&apos;s social battery, whether the cost is acceptable for everyone, and whether the plan fits the available time.
            Then it removes dominated plans using Harmony Pruning and returns the most balanced group plan.
          </div>
        </article>
        <article className="concept-card">
          <strong>Harmony Pruning</strong>
          <div className="concept-more">
            If one plan has a higher or equal ECHO score, costs less or equal, takes less or equal time, and is at least as fair, the
            weaker plan is removed.
          </div>
        </article>
        <article className="concept-card">
          <strong>Complexity</strong>
          <div className="concept-more">
            Meeting point evaluation: O(m * f). Event compatibility: O(e * f * t). Plan generation: O(m * e). Harmony pruning: O(p^2).
            Ranking: O(p log p). Total simple version: O(m*f + e*f*t + m*e + p^2 + p log p).
          </div>
        </article>
      </div>
    </section>
  );
}
