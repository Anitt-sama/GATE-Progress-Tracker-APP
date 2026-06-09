// Utility helpers for the GATE tracker
export function daysBetween(a, b) {
  const d1 = new Date(a);
  const d2 = new Date(b);
  return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
}

export function pct(num, denom) {
  if (!denom || denom <= 0) return 0;
  return Math.min(100, Math.max(0, (num / denom) * 100));
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function statusFromExpectedVsActual(actualPct, expectedPct) {
  if (actualPct >= expectedPct - 5) return "success"; // on track
  if (actualPct >= expectedPct - 15) return "warning"; // slightly behind
  return "danger";
}

export function statusLabel(s) {
  if (s === "success") return "ON TRACK";
  if (s === "warning") return "BEHIND";
  if (s === "danger") return "HIGH RISK";
  return s?.toUpperCase() || "—";
}

export function colorForStatus(s) {
  if (s === "success") return "#34C759";
  if (s === "warning") return "#FFCC00";
  if (s === "danger") return "#FF3B30";
  return "#71717A";
}

export function subjectExpectedProgress(subject, today = new Date()) {
  if (!subject.start_date || !subject.target_date) return 0;
  const s = new Date(subject.start_date);
  const e = new Date(subject.target_date);
  const total = Math.max((e - s) / 86400000, 1);
  const elapsed = Math.max((today - s) / 86400000, 0);
  return Math.min(100, (elapsed / total) * 100);
}

export function subjectActualProgress(subject) {
  if (!subject.planned_hours || subject.planned_hours <= 0) return 0;
  return Math.min(100, (subject.hours_completed / subject.planned_hours) * 100);
}

export function toCSV(rows, headers) {
  if (!rows?.length) return headers.join(",");
  const escape = (v) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  };
  const lines = [headers.join(",")];
  rows.forEach((r) => lines.push(headers.map((h) => escape(r[h])).join(",")));
  return lines.join("\n");
}

export function downloadFile(name, content, type = "application/json") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 0);
}
