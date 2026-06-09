import { useEffect, useMemo, useState } from "react";
import { listSubjects, listRevisions, createRevision, deleteRevision } from "@/lib/api";
import { SectionHeader, ProgressBar } from "@/components/Primitives";
import { todayISO } from "@/lib/gate";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

export default function RevisionPage() {
  const [subjects, setSubjects] = useState([]);
  const [revisions, setRevisions] = useState([]);
  const [form, setForm] = useState({
    subject_id: "",
    revision_number: 1,
    date: todayISO(),
    time_spent: 1,
    coverage: 50,
    confidence: 7,
    notes: "",
  });

  const reload = () => {
    listSubjects().then((s) => {
      setSubjects(s);
      setForm((f) => ({ ...f, subject_id: f.subject_id || s[0]?.id || "" }));
    });
    listRevisions().then(setRevisions);
  };
  useEffect(() => { reload(); }, []);

  const submit = async (e) => {
    e?.preventDefault();
    if (!form.subject_id) return toast.error("Pick subject");
    try {
      await createRevision({
        ...form,
        revision_number: parseInt(form.revision_number),
        time_spent: parseFloat(form.time_spent) || 0,
        coverage: parseFloat(form.coverage) || 0,
        confidence: parseInt(form.confidence) || 5,
      });
      toast.success("Revision logged");
      setForm((f) => ({ ...f, notes: "" }));
      reload();
    } catch { toast.error("Save failed"); }
  };

  const grid = useMemo(() => {
    // Build map: subject_id -> {1..4: { coverage, confidence, date }}
    const map = {};
    subjects.forEach((s) => { map[s.id] = { 1: null, 2: null, 3: null, 4: null }; });
    revisions.forEach((r) => {
      if (!map[r.subject_id]) map[r.subject_id] = { 1: null, 2: null, 3: null, 4: null };
      const cur = map[r.subject_id][r.revision_number];
      if (!cur || r.date > cur.date) map[r.subject_id][r.revision_number] = r;
    });
    return map;
  }, [subjects, revisions]);

  const subjMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s.name])), [subjects]);

  return (
    <div className="space-y-6" data-testid="revision-page">
      <SectionHeader kicker="Phase 3" title="Revision Tracker" />

      <form onSubmit={submit} className="bg-zinc-900 border border-zinc-800 p-5 grid grid-cols-1 md:grid-cols-12 gap-3" data-testid="revision-form">
        <Sel label="Subject" value={form.subject_id} onChange={v => setForm({ ...form, subject_id: v })} span="md:col-span-3" testId="rev-subject">
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Sel>
        <Sel label="Pass" value={form.revision_number} onChange={v => setForm({ ...form, revision_number: v })} span="md:col-span-1" testId="rev-num">
          {[1,2,3,4].map(n => <option key={n} value={n}>R{n}</option>)}
        </Sel>
        <Inp label="Date" type="date" value={form.date} onChange={v => setForm({ ...form, date: v })} span="md:col-span-2" testId="rev-date" />
        <Inp label="Hours" type="number" step="0.25" value={form.time_spent} onChange={v => setForm({ ...form, time_spent: v })} span="md:col-span-1" testId="rev-time" />
        <Inp label="Coverage %" type="number" value={form.coverage} onChange={v => setForm({ ...form, coverage: v })} span="md:col-span-2" testId="rev-coverage" />
        <Inp label="Confidence" type="number" min="1" max="10" value={form.confidence} onChange={v => setForm({ ...form, confidence: v })} span="md:col-span-1" testId="rev-confidence" />
        <div className="md:col-span-2 flex items-end">
          <button data-testid="rev-submit" type="submit" className="w-full bg-[#007AFF] hover:bg-[#0064D1] text-white px-3 py-2 text-sm font-semibold inline-flex items-center justify-center gap-1.5">
            <Plus className="h-4 w-4" /> Log Pass
          </button>
        </div>
      </form>

      <div>
        <h3 className="font-display text-lg font-bold tracking-tight mb-3">Heatmap · 4 Revisions × Subject</h3>
        <div className="border border-zinc-800 overflow-x-auto">
          <table className="w-full text-sm" data-testid="revision-heatmap">
            <thead>
              <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
                <th className="text-left px-4 py-3">Subject</th>
                {[1,2,3,4].map(n => <th key={n} className="px-4 py-3 text-center">R{n}</th>)}
              </tr>
            </thead>
            <tbody>
              {subjects.map((s) => (
                <tr key={s.id} className="border-b border-zinc-900" data-testid={`heatmap-row-${s.id}`}>
                  <td className="px-4 py-3">{s.name}</td>
                  {[1,2,3,4].map((n) => {
                    const r = grid[s.id]?.[n];
                    const cov = r?.coverage || 0;
                    const conf = r?.confidence || 0;
                    const bg = !r
                      ? "bg-zinc-950 border border-zinc-800 text-zinc-700"
                      : cov >= 80 && conf >= 7
                      ? "bg-success-10 border border-success-30 text-success"
                      : cov >= 50
                      ? "bg-warning-10 border border-warning-30 text-warning"
                      : "bg-danger-10 border border-danger-30 text-danger";
                    return (
                      <td key={n} className="px-2 py-2 text-center">
                        <div className={`mx-auto px-3 py-2 min-w-[80px] ${bg}`}>
                          <div className="font-mono tabular text-sm">{r ? `${cov}%` : "—"}</div>
                          <div className="font-mono tabular text-[10px] opacity-70">{r ? `c${conf}` : ""}</div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="font-display text-lg font-bold tracking-tight mb-3">Recent Revisions</h3>
        <div className="border border-zinc-800 overflow-x-auto">
          <table className="w-full text-sm" data-testid="revisions-table">
            <thead>
              <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Subject</th>
                <th className="text-left px-4 py-3">Pass</th>
                <th className="text-right px-4 py-3">Time (h)</th>
                <th className="text-left px-4 py-3 w-40">Coverage</th>
                <th className="text-right px-4 py-3">Conf.</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {revisions.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-zinc-500 text-sm">No revisions yet.</td></tr>}
              {revisions.map((r) => (
                <tr key={r.id} className="border-b border-zinc-900" data-testid={`revision-row-${r.id}`}>
                  <td className="px-4 py-3 font-mono tabular">{r.date}</td>
                  <td className="px-4 py-3">{subjMap[r.subject_id] || "—"}</td>
                  <td className="px-4 py-3 text-info font-semibold">R{r.revision_number}</td>
                  <td className="px-4 py-3 text-right font-mono tabular">{r.time_spent}</td>
                  <td className="px-4 py-3">
                    <ProgressBar value={r.coverage} status={r.coverage >= 80 ? "success" : r.coverage >= 50 ? "warning" : "danger"} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular">{r.confidence}/10</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={async () => { await deleteRevision(r.id); toast.success("Deleted"); reload(); }} className="text-zinc-500 hover:text-danger" data-testid={`revision-delete-${r.id}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
function Sel({ label, value, onChange, children, span = "", testId }) {
  return (
    <div className={span}>
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1.5">{label}</div>
      <select data-testid={testId} className={inp} value={value} onChange={e => onChange(e.target.value)}>{children}</select>
    </div>
  );
}
