import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { listSubjects, listLogs, createLog, deleteLog } from "@/lib/api";
import { SectionHeader } from "@/components/Primitives";
import { todayISO } from "@/lib/gate";
import { toast } from "sonner";
import { Trash2, Plus } from "lucide-react";

export default function DailyLog() {
  const [params] = useSearchParams();
  const [subjects, setSubjects] = useState([]);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState({
    date: todayISO(),
    subject_id: "",
    hours: 1,
    classes: 0,
    topics: "",
    questions_solved: 0,
    notes: "",
  });

  const reload = () => {
    listSubjects().then((s) => {
      setSubjects(s);
      setForm((f) => ({ ...f, subject_id: f.subject_id || params.get("subject") || s[0]?.id || "" }));
    });
    listLogs({ limit: 200 }).then(setLogs);
  };
  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e?.preventDefault();
    if (!form.subject_id) { toast.error("Choose a subject"); return; }
    try {
      await createLog({ ...form, hours: parseFloat(form.hours) || 0, classes: parseInt(form.classes) || 0, questions_solved: parseInt(form.questions_solved) || 0 });
      toast.success("Session logged");
      setForm((f) => ({ ...f, hours: 0, classes: 0, topics: "", questions_solved: 0, notes: "" }));
      reload();
    } catch (err) { toast.error("Could not save"); }
  };

  const subjMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s.name])), [subjects]);

  const remove = async (id) => {
    if (!window.confirm("Delete this log?")) return;
    await deleteLog(id);
    toast.success("Log deleted");
    reload();
  };

  return (
    <div className="space-y-6" data-testid="log-page">
      <SectionHeader kicker="Action" title="Daily Study Log" />

      <form onSubmit={submit} className="bg-zinc-900 border border-zinc-800 p-5 grid grid-cols-1 md:grid-cols-12 gap-3" data-testid="log-form">
        <div className="md:col-span-2">
          <Lbl>Date</Lbl>
          <input data-testid="log-date" type="date" className={inp} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
        </div>
        <div className="md:col-span-3">
          <Lbl>Subject</Lbl>
          <select data-testid="log-subject" className={inp} value={form.subject_id} onChange={e => setForm({ ...form, subject_id: e.target.value })}>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="md:col-span-1">
          <Lbl>Hours</Lbl>
          <input data-testid="log-hours" type="number" step="0.25" min="0" className={inp} value={form.hours} onChange={e => setForm({ ...form, hours: e.target.value })} />
        </div>
        <div className="md:col-span-1">
          <Lbl>Classes</Lbl>
          <input data-testid="log-classes" type="number" min="0" className={inp} value={form.classes} onChange={e => setForm({ ...form, classes: e.target.value })} />
        </div>
        <div className="md:col-span-1">
          <Lbl>Q's</Lbl>
          <input data-testid="log-questions" type="number" min="0" className={inp} value={form.questions_solved} onChange={e => setForm({ ...form, questions_solved: e.target.value })} />
        </div>
        <div className="md:col-span-3">
          <Lbl>Topics</Lbl>
          <input data-testid="log-topics" className={inp} placeholder="e.g. Mohr circle, plane stress" value={form.topics} onChange={e => setForm({ ...form, topics: e.target.value })} />
        </div>
        <div className="md:col-span-1 flex items-end">
          <button data-testid="log-submit" type="submit" className="w-full bg-[#007AFF] hover:bg-[#0064D1] text-white px-3 py-2 text-sm font-semibold inline-flex items-center justify-center gap-1.5">
            <Plus className="h-4 w-4" /> Log
          </button>
        </div>
        <div className="md:col-span-12">
          <Lbl>Notes (optional)</Lbl>
          <input data-testid="log-notes" className={inp} placeholder="What went well, what was hard..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
        </div>
      </form>

      <div className="border border-zinc-800 overflow-x-auto">
        <table className="w-full text-sm" data-testid="logs-table">
          <thead>
            <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
              <th className="text-left px-4 py-3">Date</th>
              <th className="text-left px-4 py-3">Subject</th>
              <th className="text-right px-4 py-3">Hours</th>
              <th className="text-right px-4 py-3 hidden sm:table-cell">Classes</th>
              <th className="text-right px-4 py-3 hidden sm:table-cell">Q's</th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Topics</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-zinc-500 text-sm">No logs yet. Start your first session above.</td></tr>
            )}
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-zinc-900" data-testid={`log-row-${l.id}`}>
                <td className="px-4 py-3 font-mono tabular text-zinc-300">{l.date}</td>
                <td className="px-4 py-3">{subjMap[l.subject_id] || "—"}</td>
                <td className="px-4 py-3 text-right font-mono tabular">{l.hours}</td>
                <td className="px-4 py-3 text-right font-mono tabular hidden sm:table-cell">{l.classes}</td>
                <td className="px-4 py-3 text-right font-mono tabular hidden sm:table-cell">{l.questions_solved}</td>
                <td className="px-4 py-3 text-zinc-400 hidden md:table-cell truncate max-w-xs">{l.topics}</td>
                <td className="px-4 py-3 text-right">
                  <button data-testid={`log-delete-${l.id}`} onClick={() => remove(l.id)} className="text-zinc-500 hover:text-danger">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const inp = "w-full bg-zinc-950 border border-zinc-800 text-sm px-3 py-2 focus:outline-none focus:border-[#007AFF] font-mono tabular";
function Lbl({ children }) { return <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1.5">{children}</div>; }
