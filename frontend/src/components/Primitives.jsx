export function KpiCard({ label, value, unit, accent = "#FFFFFF", sub, testId }) {
  return (
    <div
      data-testid={testId}
      className="bg-zinc-900 border border-zinc-800 p-5 hover:border-zinc-700 transition-colors duration-150"
    >
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">{label}</div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="font-display text-3xl sm:text-4xl font-black tracking-tighter tabular" style={{ color: accent }}>
          {value}
        </span>
        {unit && <span className="text-xs font-mono text-zinc-500 tabular">{unit}</span>}
      </div>
      {sub && <div className="mt-1 text-xs text-zinc-500 tabular">{sub}</div>}
    </div>
  );
}

export function StatusBadge({ status, label, testId }) {
  const map = {
    success: { bg: "bg-success-10", border: "border-success-30", color: "text-success" },
    warning: { bg: "bg-warning-10", border: "border-warning-30", color: "text-warning" },
    danger: { bg: "bg-danger-10", border: "border-danger-30", color: "text-danger" },
    info: { bg: "bg-info-10", border: "border-info-30", color: "text-info" },
    neutral: { bg: "bg-zinc-900", border: "border-zinc-700", color: "text-zinc-400" },
  };
  const c = map[status] || map.neutral;
  return (
    <span
      data-testid={testId}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase border ${c.bg} ${c.border} ${c.color}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${c.color.replace("text-", "bg-")}`} />
      {label}
    </span>
  );
}

export function ProgressBar({ value = 0, status = "info", height = "h-1.5", testId }) {
  const color = {
    success: "#34C759",
    warning: "#FFCC00",
    danger: "#FF3B30",
    info: "#007AFF",
  }[status];
  return (
    <div className={`w-full ${height} bg-zinc-800 overflow-hidden`} data-testid={testId}>
      <div
        className="h-full transition-all duration-300"
        style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }}
      />
    </div>
  );
}

export function SectionHeader({ title, kicker, right, testId }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5" data-testid={testId}>
      <div>
        {kicker && (
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">{kicker}</div>
        )}
        <h2 className="font-display text-2xl sm:text-3xl font-black tracking-tighter">{title}</h2>
      </div>
      {right}
    </div>
  );
}

export function EmptyState({ title, hint, testId }) {
  return (
    <div className="border border-dashed border-zinc-800 p-10 text-center" data-testid={testId}>
      <div className="font-display text-lg font-bold text-zinc-300">{title}</div>
      {hint && <div className="mt-1 text-sm text-zinc-500">{hint}</div>}
    </div>
  );
}
