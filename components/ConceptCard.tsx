export default function ConceptCard({
  title,
  summary,
  visual,
  className,
  children,
}: {
  title: string;
  summary: string;
  visual?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <details className={className ? `concept-card ${className}` : "concept-card"}>
      <summary>
        {visual}
        <strong>{title}</strong>
        <p>{summary}</p>
      </summary>
      <div className="concept-more">{children}</div>
    </details>
  );
}
