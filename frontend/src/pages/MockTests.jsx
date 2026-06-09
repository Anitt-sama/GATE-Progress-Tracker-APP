import { useEffect, useMemo, useState } from "react";
import { listMocks, createMock, deleteMock } from "@/lib/api";
import { SectionHeader, KpiCard } from "@/components/Primitives";
import { todayISO } from "@/lib/gate";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from "recharts";

export default function MockTests() {
  const [mocks, setMocks] = useState([]);
  const [form, setForm] = useState({
    name: "", date: todayISO(), score: 0, total_marks: 100, rank: "", attempted: 0, unattempted: 0, correct: 0, incorrect: 0, notes: "",
  });

  const reload = () => listMocks().then(setMocks);
  useEffect(() => { reload(); }, []);

  const stats = useMemo(() => {
    if (!mocks.length) return { avg: 0, best: 0, worst: 0, last5: 0, last10: 0, trend: [], predicted: 0 };
    const scores = mocks.map(m => m.score);
    const avg = scores.reduce((a,b)=>a+b,0)/scores.length;
    const last5 = mocks.slice(-5);
    const last10 = mocks.slice(-10);
    return {
      avg,
      best: Math.max(...scores),
      worst: Math.min(...scores),
      last5: last5.reduce((a,b)=>a+b.score,0)/last5.length,
      last10: last10.reduce((a,b)=>a+b.score,0)/last10.length,
      trend: mocks.map(m => ({ name: m.name, date: m.date, score: m.score })),
      predicted: Math.round(last5.reduce((a,b)=>a+b.score,0)/last5.length * 0.85 + avg * 0.15),
    };
  }, [mocks]);

  const submit = async (e) => {
    e?.preventDefault();
    if (!form.name.trim()) return toast.error("Test name required");
    try {
      await createMock({
        ...form,
        score: parseFloat(form.score) || 0,
        total_marks: parseFloat(form.total_marks) || 100,
        rank: form.rank ? parseInt(form.rank) : null,
        attempted: parseInt(form.attempted) || 0,
        unattempted: parseInt(form.unattempted) || 0,
        correct: parseInt(form.correct) || 0,
        incorrect: parseInt(form.incorrect) || 0,
      });
      toast.success("Mock saved");
      setForm({ name: "", date: todayISO(), score: 0, total_marks: 100, rank: "", attempted: 0, unattempted: 0, correct: 0, incorrect: 0, notes: "" });
      reload();
    } catch { toast.error("Save failed"); }
  };

  return (
    <div className="space-y-6" data-testid="mocks-page">
      <SectionHeader kicker="Phase 4" title="Mock Tests" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Tests" value={mocks.length} testId="kpi-mock-count" />
        <KpiCard label="Average" value={stats.avg.toFixed(1)} accent="#007AFF" testId="kpi-mock-avg" />
        <KpiCard label="Best" value={stats.best.toFixed(1)} accent="#34C759" testId="kpi-mock-best" />
        <KpiCard label="Predicted" value={stats.predicted} unit="/100" accent="#FFCC00" testId="kpi-mock-predicted" />
      </div>

      {mocks.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 p-5 h-72" data-testid="mock-trend-chart">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3">Score Trend</div>
          <ResponsiveContainer width="100%" height="90%">
            <LineChart data={stats.trend}>
              <CartesianGrid stroke="#27272A" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#71717A" tick={{ fontSize: 11 }} />
              <YAxis stroke="#71717A" tick={{ fontSize: 11 }} domain={[0, 100]} />
              <Tooltip contentStyle={{ background: "#141414", border: "1px solid #27272A", fontSize: 12 }} />
              <ReferenceLine y={65} stroke="#FFCC00" strokeDasharray="3 3" label={{ value: "AIR<250 Min", fill: "#FFCC00", fontSize: 10, position: "right" }} />
              <Line type="monotone" dataKey="score" stroke="#007AFF" strokeWidth={2} dot={{ r: 3, fill: "#007AFF" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <form onSubmit={submit} className="bg-zinc-900 border border-zinc-800 p-5 grid grid-cols-1 md:grid-cols-12 gap-3" data-testid="mock-form">
        <Inp label="Test name" value={form.name} onChange={v => setForm({ ...form, name: v })} span="md:col-span-3" testId="mock-name" />
        <Inp label="Date" type="date" value={form.date} onChange={v => setForm({ ...form, date: v })} span="md:col-span-2" testId="mock-date" />
        <Inp label="Score" type="number" step="0.25" value={form.score} onChange={v => setForm({ ...form, score: v })} span="md:col-span-1" testId="mock-score" />
        <Inp label="Total" type="number" value={form.total_marks} onChange={v => setForm({ ...form, total_marks: v })} span="md:col-span-1" testId="mock-total" />
        <Inp label="Rank" type="number" value={form.rank} onChange={v => setForm({ ...form, rank: v })} span="md:col-span-1" testId="mock-rank" />
        <Inp label="Attempted" type="number" value={form.attempted} onChange={v => setForm({ ...form, attempted: v })} span="md:col-span-1" testId="mock-attempted" />
        <Inp label="Correct" type="number" value={form.correct} onChange={v => setForm({ ...form, correct: v })} span="md:col-span-1" testId="mock-correct" />
        <Inp label="Incorrect" type="number" value={form.incorrect} onChange={v => setForm({ ...form, incorrect: v })} span="md:col-span-1" testId="mock-incorrect" />
        <div className="md:col-span-1 flex items-end">
          <button data-testid="mock-submit" type="submit" className="w-full bg-[#007AFF] hover:bg-[#0064D1] text-white px-3 py-2 text-sm font-semibold inline-flex items-center justify-center gap-1.5">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </form>

      <div className="border border-zinc-800 overflow-x-auto">
        <table className="w-full text-sm" data-testid="mocks-table">
          <thead>
            <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
              <th className="text-left px-4 py-3">Date</th>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-right px-4 py-3">Score</th>
              <th className="text-right px-4 py-3 hidden sm:table-cell">Rank</th>
              <th className="text-right px-4 py-3 hidden md:table-cell">Acc.</th>
              <th className="text-right px-4 py-3 hidden md:table-cell">Att/Tot</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {mocks.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-zinc-500 text-sm">No mock tests recorded.</td></tr>}
            {mocks.slice().reverse().map((m) => {
              const acc = m.attempted ? ((m.correct / m.attempted) * 100).toFixed(0) : "—";
              return (
                <tr key={m.id} className="border-b border-zinc-900" data-testid={`mock-row-${m.id}`}>
                  <td className="px-4 py-3 font-mono tabular">{m.date}</td>
                  <td className="px-4 py-3">{m.name}</td>
                  <td className="px-4 py-3 text-right font-mono tabular font-bold">{m.score}/{m.total_marks}</td>
                  <td className="px-4 py-3 text-right font-mono tabular hidden sm:table-cell">{m.rank || "—"}</td>
                  <td className="px-4 py-3 text-right font-mono tabular hidden md:table-cell">{acc}{m.attempted ? "%" : ""}</td>
                  <td className="px-4 py-3 text-right font-mono tabular hidden md:table-cell">{m.attempted}/{m.attempted + m.unattempted}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={async () => { await deleteMock(m.id); toast.success("Deleted"); reload(); }} className="text-zinc-500 hover:text-danger" data-testid={`mock-delete-${m.id}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const inp = "w-full bg-zinc-950 border border-zinc-800 text-sm px-3 py-2 focus:outline-none focus:border-[#007AFF] font-mono tabular";
function Inp({ label, value, onChange, span = "", testId, ...rest }) {
  return (
    <div className={span}>
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1.5">{label}</div>
      <input data-testid={testId} className={inp} value={value} onChange={e => onChange(e.target.value)} {...rest} />
    </div>
  );
}
