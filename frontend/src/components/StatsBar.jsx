const cards = [
  { key: "total", label: "Total", className: "stat-total" },
  { key: "open", label: "Open", className: "stat-open" },
  { key: "investigating", label: "Investigating", className: "stat-investigating" },
  { key: "resolved", label: "Resolved", className: "stat-resolved" },
  { key: "critical", label: "Critical", className: "stat-critical" },
];

function StatsBar({ stats }) {
  const values = {
    total: stats?.total ?? 0,
    open: stats?.statusBreakdown?.open ?? 0,
    investigating: stats?.statusBreakdown?.investigating ?? 0,
    resolved: stats?.statusBreakdown?.resolved ?? 0,
    critical: stats?.severityBreakdown?.critical ?? 0,
  };

  return (
    <section className="stats-grid" aria-label="Incident statistics">
      {cards.map((card) => (
        <article className={`stat-card ${card.className}`} key={card.key}>
          <span className="stat-label">{card.label}</span>
          <strong className="stat-value">{values[card.key]}</strong>
        </article>
      ))}
    </section>
  );
}

export default StatsBar;
