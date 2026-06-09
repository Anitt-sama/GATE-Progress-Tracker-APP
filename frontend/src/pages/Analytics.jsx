import { useEffect, useMemo, useState } from "react";
import { listSubjects, listLogs, listMocks, listRevisions } from "@/lib/api";
import { SectionHeader } from "@/components/Primitives";
import {
  ResponsiveContainer,
  BarChart, Bar,
  LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";
import { subjectActualProgress } from "@/lib/gate";

export default function Analytics() {
  const [subjects, setSubjects] = useState([]);
  const [logs, setLogs] = useState([]);
  const [mocks, setMocks] = useState([]);
  const [revisions, setRevisions] = useState([]);

  useEffect(() => {
    Promise.all([listSubjects(), listLogs({ limit: 5000 }), listMocks(), listRevisions()]).then(
      ([s, l, m, r]) => { setSubjects(s); setLogs(l); setMocks(m); setRevisions(r); }
    );
  }, []);

  const daily = useMemo(() => {
    const map = {};
    logs.forEach(l => { map[l.date] = (map[l.date] || 0) + (l.hours || 0); });
    // last 30 days
    const out = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today); d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      out.push({ date: key.slice(5), hours: +(map[key] || 0).toFixed(2) });
    }
    return out;
  }, [logs]);

  const weekly = useMemo(() => {
    // last 8 weeks
    const map = {};
    logs.forEach(l => {
      const d = new Date(l.date);
      const day = d.getDay();
      const monday = new Date(d); monday.setDate(d.getDate() - ((day + 6) % 7));
      const key = monday.toISOString().slice(0, 10);
      map[key] = (map[key] || 0) + (l.hours || 0);
    });
    const today = new Date();
    const day = today.getDay();
    const currentMonday = new Date(today); currentMonday.setDate(today.getDate() - ((day + 6) % 7));
    const out = [];
    for (let i = 7; i >= 0; i--) {
      const d = new Date(currentMonday); d.setDate(currentMonday.getDate() - i * 7);
      const key = d.toISOString().slice(0, 10);
      out.push({ week: key.slice(5), hours: +(map[key] || 0).toFixed(2) });
    }
    return out;
  }, [logs]);

  const completion = useMemo(() =>
    subjects.map(s => ({ name: s.name.slice(0, 14), completion: +subjectActualProgress(s).toFixed(0), weightage: s.weightage })),
    [subjects]);

  const revProgress = useMemo(() => {
    const m = { R1: 0, R2: 0, R3: 0, R4: 0 };
    const seen = { R1: new Set(), R2: new Set(), R3: new Set(), R4: new Set() };
    revisions.forEach(r => { seen[`R${r.revision_number}`]?.add(r.subject_id); });
    const totalSubs = subjects.length || 1;
    [1,2,3,4].forEach(n => { m[`R${n}`] = Math.round((seen[`R${n}`].size / totalSubs) * 100); });
    return [
      { name: "R1", pct: m.R1 },
      { name: "R2", pct: m.R2 },
      { name: "R3", pct: m.R3 },
      { name: "R4", pct: m.R4 },
    ];
  }, [revisions, subjects]);

  return (
    <div className="space-y-8" data-testid="analytics-page">
      <SectionHeader kicker="Visualization" title="Analytics" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Daily Study Hours · Last 30 Days" testId="chart-daily">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={daily}>
              <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#71717A" tick={{ fontSize: 10 }} />
              <YAxis stroke="#71717A" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#141414", border: "1px solid #27272A", fontSize: 12 }} />
              <Bar dataKey="hours" fill="#007AFF" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Weekly Hours · Last 8 Weeks" testId="chart-weekly">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={weekly}>
              <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
              <XAxis dataKey="week" stroke="#71717A" tick={{ fontSize: 10 }} />
              <YAxis stroke="#71717A" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#141414", border: "1px solid #27272A", fontSize: 12 }} />
              <Bar dataKey="hours" fill="#34C759" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Subject Completion %" testId="chart-completion" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={completion} layout="vertical" margin={{ left: 60 }}>
              <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
              <XAxis type="number" stroke="#71717A" tick={{ fontSize: 11 }} domain={[0, 100]} />
              <YAxis dataKey="name" type="category" stroke="#71717A" tick={{ fontSize: 11 }} width={120} />
              <Tooltip contentStyle={{ background: "#141414", border: "1px solid #27272A", fontSize: 12 }} />
              <Bar dataKey="completion" fill="#007AFF" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Weightage vs Completion" testId="chart-weightage">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={completion}>
              <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke="#71717A" tick={{ fontSize: 9 }} interval={0} angle={-30} textAnchor="end" height={60} />
              <YAxis stroke="#71717A" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#141414", border: "1px solid #27272A", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="weightage" fill="#FFCC00" name="Weightage" />
              <Bar dataKey="completion" fill="#007AFF" name="Completion %" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Revision Progress" testId="chart-revision">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={revProgress}>
              <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke="#71717A" tick={{ fontSize: 11 }} />
              <YAxis stroke="#71717A" tick={{ fontSize: 11 }} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: "#141414", border: "1px solid #27272A", fontSize: 12 }} />
              <Bar dataKey="pct" fill="#A855F7" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {mocks.length > 0 && (
          <Card title="Mock Score Trend" testId="chart-mocks" className="lg:col-span-2">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={mocks.map(m => ({ date: m.date, score: m.score, name: m.name }))}>
                <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="#71717A" tick={{ fontSize: 11 }} />
                <YAxis stroke="#71717A" tick={{ fontSize: 11 }} domain={[0, 100]} />
                <Tooltip contentStyle={{ background: "#141414", border: "1px solid #27272A", fontSize: 12 }} />
                <Line type="monotone" dataKey="score" stroke="#007AFF" strokeWidth={2} dot={{ r: 3, fill: "#007AFF" }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        )}
      </div>
    </div>
  );
}

function Card({ title, children, testId, className = "" }) {
  return (
    <div className={`bg-zinc-900 border border-zinc-800 p-5 ${className}`} data-testid={testId}>
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3">{title}</div>
      {children}
    </div>
  );
}
