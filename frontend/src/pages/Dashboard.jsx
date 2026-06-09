import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getDashboard, listSubjects } from "@/lib/api";
import { KpiCard, StatusBadge, ProgressBar, SectionHeader } from "@/components/Primitives";
import { subjectActualProgress, subjectExpectedProgress, statusFromExpectedVsActual } from "@/lib/gate";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { Flame, TrendingUp, ArrowRight } from "lucide-react";

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [subjects, setSubjects] = useState([]);

  useEffect(() => {
    Promise.all([getDashboard(), listSubjects()]).then(([dash, subs]) => {
      setD(dash);
      setSubjects(subs);
    });
  }, []);

  const studyNext = useMemo(() => {
    if (!subjects.length) return null;
    const today = new Date();
    // Score = weightage * (1 - completion%) + urgency
    let best = null;
    let bestScore = -Infinity;
    subjects.forEach((s) => {
      const actual = subjectActualProgress(s);
      const expected = subjectExpectedProgress(s, today);
      const gap = Math.max(expected - actual, 0);
      const score = (s.weightage || 1) * (100 - actual) / 100 + gap * 1.5;
      if (score > bestScore) {
        bestScore = score;
        best = s;
      }
    });
    return best;
  }, [subjects]);

  if (!d) return <div className="text-zinc-500 text-sm font-mono">Loading…</div>;

  const readinessStatus =
    d.readiness_status === "Competitive for AIR < 250"
      ? "success"
      : d.readiness_status === "On Track"
      ? "warning"
      : "danger";

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* HERO */}
      <div className="grid-noise border border-zinc-800 p-6 md:p-8" data-testid="hero-section">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              Operation • AIR &lt; 250
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter mt-2">
              {d.days_to_gate} <span className="text-zinc-500">DAYS</span>
            </h1>
            <div className="text-sm text-zinc-400 mt-1">
              Until GATE 2027 · <span className="font-mono tabular">{d.gate_date}</span>
            </div>
          </div>
          <div className="flex flex-col items-start md:items-end gap-2">
            <StatusBadge status={readinessStatus} label={d.readiness_status} testId="readiness-status" />
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Readiness</div>
            <div className="font-display text-3xl font-black tabular" data-testid="readiness-value">
              {d.readiness_pct}%
            </div>
            <div className="w-64">
              <ProgressBar value={d.readiness_pct} status={readinessStatus} height="h-1" />
            </div>
          </div>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <KpiCard label="Overall %" value={d.weighted_completion_pct} unit="%" testId="kpi-overall" />
        <KpiCard label="Today" value={d.today_hours} unit="hrs" testId="kpi-today" />
        <KpiCard label="This Week" value={d.week_hours} unit="hrs" testId="kpi-week" />
        <KpiCard label="This Month" value={d.month_hours} unit="hrs" testId="kpi-month" />
        <KpiCard
          label="Streak"
          value={d.current_streak}
          unit="d"
          accent="#FFCC00"
          sub={`Longest: ${d.longest_streak}d`}
          testId="kpi-streak"
        />
        <KpiCard
          label="Predicted Score"
          value={d.predicted_score}
          unit={`/${d.target_score_max}`}
          accent="#007AFF"
          sub={`Target ${d.target_score_min}-${d.target_score_max}`}
          testId="kpi-predicted"
        />
      </div>

      {/* Grid 2: Study next + On/Off Track + Mocks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Study Next */}
        <div className="bg-zinc-900 border border-zinc-800 p-6" data-testid="study-next-card">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Study Next</div>
            <Flame className="h-4 w-4 text-[#FFCC00]" />
          </div>
          {studyNext ? (
            <>
              <div className="font-display text-xl font-bold tracking-tight mt-3" data-testid="study-next-subject">
                {studyNext.name}
              </div>
              <div className="text-sm text-zinc-500 mt-1">
                Weightage {studyNext.weightage}% · Priority {studyNext.priority}
              </div>
              <div className="mt-4">
                <ProgressBar
                  value={subjectActualProgress(studyNext)}
                  status={statusFromExpectedVsActual(
                    subjectActualProgress(studyNext),
                    subjectExpectedProgress(studyNext)
                  )}
                />
                <div className="flex justify-between text-xs mt-2 font-mono tabular">
                  <span className="text-zinc-500">{studyNext.hours_completed}h / {studyNext.planned_hours}h</span>
                  <span className="text-zinc-300">{Math.round(subjectActualProgress(studyNext))}%</span>
                </div>
              </div>
              <Link
                to={`/log?subject=${studyNext.id}`}
                data-testid="study-next-log-link"
                className="mt-5 inline-flex items-center gap-1.5 text-sm text-[#007AFF] hover:text-white transition-colors"
              >
                Log study session <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <div className="mt-3 text-sm text-zinc-500">Add subjects to see recommendations.</div>
          )}
        </div>

        {/* On/Off Track */}
        <div className="bg-zinc-900 border border-zinc-800 p-6" data-testid="track-card">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Schedule Health</div>
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div className="bg-success-10 border border-success-30 p-3">
              <div className="text-[10px] font-mono uppercase tracking-widest text-success">On Track</div>
              <div className="font-display text-3xl font-black tabular text-success mt-1">{d.subjects_on_track}</div>
            </div>
            <div className="bg-danger-10 border border-danger-30 p-3">
              <div className="text-[10px] font-mono uppercase tracking-widest text-danger">Behind</div>
              <div className="font-display text-3xl font-black tabular text-danger mt-1">{d.subjects_behind}</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
            <div>
              <div className="text-zinc-500">Total Hours</div>
              <div className="font-mono tabular text-zinc-200 mt-0.5">{d.total_hours}</div>
            </div>
            <div>
              <div className="text-zinc-500">Total Classes</div>
              <div className="font-mono tabular text-zinc-200 mt-0.5">{d.total_classes}</div>
            </div>
          </div>
        </div>

        {/* Mocks */}
        <div className="bg-zinc-900 border border-zinc-800 p-6" data-testid="mocks-card">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Mock Trend</div>
            <TrendingUp className="h-4 w-4 text-[#007AFF]" />
          </div>
          {d.mocks.count > 0 ? (
            <>
              <div className="font-display text-2xl font-bold tabular mt-3">
                {d.mocks.average}<span className="text-zinc-500 text-sm">/100 avg</span>
              </div>
              <div className="h-24 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={d.mocks.trend}>
                    <Line type="monotone" dataKey="score" stroke="#007AFF" strokeWidth={2} dot={false} />
                    <YAxis hide domain={[0, 100]} />
                    <XAxis dataKey="date" hide />
                    <Tooltip
                      contentStyle={{ background: "#141414", border: "1px solid #27272A", borderRadius: 4, fontSize: 12 }}
                      labelStyle={{ color: "#A1A1AA" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-2 text-xs font-mono tabular">
                <div><span className="text-zinc-500">Best</span> <span className="text-success">{d.mocks.best}</span></div>
                <div><span className="text-zinc-500">L5</span> <span className="text-zinc-200">{d.mocks.avg_last5}</span></div>
                <div><span className="text-zinc-500">Tests</span> <span className="text-zinc-200">{d.mocks.count}</span></div>
              </div>
            </>
          ) : (
            <div className="mt-3 text-sm text-zinc-500">
              No mocks logged yet. <Link to="/mocks" className="text-[#007AFF]" data-testid="mocks-empty-link">Add first test →</Link>
            </div>
          )}
        </div>
      </div>

      {/* Subjects overview */}
      <div>
        <SectionHeader kicker="Syllabus" title="Subject Progress" testId="subjects-header" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="subjects-grid">
          {subjects.map((s) => {
            const actual = subjectActualProgress(s);
            const expected = subjectExpectedProgress(s);
            const status = statusFromExpectedVsActual(actual, expected);
            return (
              <div key={s.id} className="bg-zinc-900 border border-zinc-800 p-4 hover:border-zinc-700 transition-colors" data-testid={`subject-row-${s.id}`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-display font-bold tracking-tight truncate">{s.name}</div>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      <span className="font-mono tabular">{s.weightage}%</span> weightage · <span className="font-mono tabular">{s.hours_completed}h/{s.planned_hours}h</span>
                    </div>
                  </div>
                  <StatusBadge
                    status={status}
                    label={status === "success" ? "ON TRACK" : status === "warning" ? "BEHIND" : "RISK"}
                  />
                </div>
                <div className="mt-3">
                  <ProgressBar value={actual} status={status} />
                </div>
                <div className="flex justify-between text-[11px] mt-1.5 font-mono tabular">
                  <span className="text-zinc-500">Actual {Math.round(actual)}%</span>
                  <span className="text-zinc-600">Expected {Math.round(expected)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
