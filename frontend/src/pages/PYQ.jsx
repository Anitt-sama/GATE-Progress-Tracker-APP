import { useEffect, useMemo, useState } from "react";
import { listSubjects, getPYQ, updatePYQ } from "@/lib/api";
import { SectionHeader, ProgressBar, StatusBadge } from "@/components/Primitives";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

export default function PYQ() {
  const [subjects, setSubjects] = useState([]);
  const [active, setActive] = useState(null);
  const [record, setRecord] = useState(null);

  useEffect(() => {
    listSubjects().then((s) => {
      setSubjects(s);
      setActive(s[0]?.id || null);
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    getPYQ(active).then(setRecord);
  }, [active]);

  const updateField = (k, v) => setRecord((r) => ({ ...r, [k]: v }));

  const save = async () => {
    if (!record) return;
    try {
      const saved = await updatePYQ(active, {
        planned: Number(record.planned) || 0,
        solved: Number(record.solved) || 0,
        correct: Number(record.correct) || 0,
        incorrect: Number(record.incorrect) || 0,
        skipped: Number(record.skipped) || 0,
        topics: record.topics || [],
      });
      setRecord(saved);
      toast.success("PYQ saved");
    } catch { toast.error("Save failed"); }
  };

  const addTopic = () => setRecord((r) => ({ ...r, topics: [...(r.topics || []), { name: "New topic", attempted: 0, correct: 0, confidence: 5 }] }));
  const updateTopic = (i, k, v) => setRecord((r) => {
    const topics = [...(r.topics || [])];
    topics[i] = { ...topics[i], [k]: v };
    return { ...r, topics };
  });
  const removeTopic = (i) => setRecord((r) => ({ ...r, topics: r.topics.filter((_, j) => j !== i) }));

  const accuracy = useMemo(() => {
    if (!record || !record.solved) return 0;
    return (record.correct / record.solved) * 100;
  }, [record]);

  const weakTopics = useMemo(() => {
    return (record?.topics || []).filter((t) => {
      const acc = t.attempted ? (t.correct / t.attempted) * 100 : 0;
      return acc < 60 || t.confidence < 5;
    });
  }, [record]);

  return (
    <div className="space-y-6" data-testid="pyq-page">
      <SectionHeader kicker="Phase 2" title="PYQ Tracker" />

      <div className="flex flex-wrap gap-1.5" data-testid="pyq-subject-tabs">
        {subjects.map((s) => (
          <button
            key={s.id}
            data-testid={`pyq-tab-${s.id}`}
            onClick={() => setActive(s.id)}
            className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wider border transition-colors duration-150 ${
              active === s.id ? "bg-[#007AFF] border-[#007AFF] text-white" : "bg-transparent border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white"
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      {record && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <Field label="Planned" value={record.planned} onChange={(v) => updateField("planned", v)} testId="pyq-planned" />
            <Field label="Solved" value={record.solved} onChange={(v) => updateField("solved", v)} testId="pyq-solved" />
            <Field label="Correct" value={record.correct} onChange={(v) => updateField("correct", v)} testId="pyq-correct" />
            <Field label="Incorrect" value={record.incorrect} onChange={(v) => updateField("incorrect", v)} testId="pyq-incorrect" />
            <Field label="Skipped" value={record.skipped} onChange={(v) => updateField("skipped", v)} testId="pyq-skipped" />
          </div>

          <div className="bg-zinc-900 border border-zinc-800 p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Accuracy</div>
                <div className="font-display text-3xl font-black tabular mt-1">
                  {accuracy.toFixed(1)}<span className="text-zinc-500 text-base">%</span>
                </div>
              </div>
              <StatusBadge
                status={accuracy >= 75 ? "success" : accuracy >= 50 ? "warning" : "danger"}
                label={accuracy >= 75 ? "Strong" : accuracy >= 50 ? "Moderate" : "Weak"}
                testId="pyq-accuracy-badge"
              />
            </div>
            <div className="mt-3">
              <ProgressBar value={accuracy} status={accuracy >= 75 ? "success" : accuracy >= 50 ? "warning" : "danger"} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-xl font-bold tracking-tight">Topic Breakdown</h3>
              <button data-testid="pyq-add-topic" onClick={addTopic} className="text-xs font-semibold uppercase tracking-wider text-[#007AFF] hover:text-white inline-flex items-center gap-1">
                <Plus className="h-3.5 w-3.5" /> Add Topic
              </button>
            </div>
            <div className="border border-zinc-800 overflow-x-auto">
              <table className="w-full text-sm" data-testid="pyq-topics-table">
                <thead>
                  <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
                    <th className="text-left px-4 py-3">Topic</th>
                    <th className="text-right px-4 py-3">Attempted</th>
                    <th className="text-right px-4 py-3">Correct</th>
                    <th className="text-right px-4 py-3">Accuracy</th>
                    <th className="text-right px-4 py-3">Confidence</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {(record.topics || []).length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-zinc-500 text-sm">No topics yet.</td></tr>
                  )}
                  {(record.topics || []).map((t, i) => {
                    const acc = t.attempted ? (t.correct / t.attempted) * 100 : 0;
                    return (
                      <tr key={i} className="border-b border-zinc-900" data-testid={`pyq-topic-row-${i}`}>
                        <td className="px-4 py-2">
                          <input className={inpSmall} value={t.name} onChange={e => updateTopic(i, "name", e.target.value)} data-testid={`pyq-topic-name-${i}`} />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <input type="number" className={inpSmall + " text-right w-20"} value={t.attempted} onChange={e => updateTopic(i, "attempted", parseInt(e.target.value) || 0)} />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <input type="number" className={inpSmall + " text-right w-20"} value={t.correct} onChange={e => updateTopic(i, "correct", parseInt(e.target.value) || 0)} />
                        </td>
                        <td className="px-4 py-2 text-right font-mono tabular">
                          <span className={acc >= 75 ? "text-success" : acc >= 50 ? "text-warning" : "text-danger"}>{acc.toFixed(0)}%</span>
                        </td>
                        <td className="px-4 py-2 text-right">
                          <input type="number" min="1" max="10" className={inpSmall + " text-right w-16"} value={t.confidence} onChange={e => updateTopic(i, "confidence", parseInt(e.target.value) || 1)} />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <button onClick={() => removeTopic(i)} className="text-zinc-500 hover:text-danger" data-testid={`pyq-topic-remove-${i}`}>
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

          {weakTopics.length > 0 && (
            <div className="border border-danger-30 bg-danger-10 p-4" data-testid="weak-topics-panel">
              <div className="text-[10px] font-mono uppercase tracking-widest text-danger">Weak Topics — Need Attention</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {weakTopics.map((t, i) => (
                  <span key={i} className="text-xs px-2 py-1 bg-zinc-950 border border-zinc-800 text-zinc-200">{t.name}</span>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button data-testid="pyq-save" onClick={save} className="bg-[#007AFF] hover:bg-[#0064D1] text-white px-4 py-2 text-sm font-semibold">Save PYQ</button>
          </div>
        </>
      )}
    </div>
  );
}

function Field({ label, value, onChange, testId }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 p-3">
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">{label}</div>
      <input
        data-testid={testId}
        type="number"
        className="w-full bg-transparent border-0 outline-0 font-display text-2xl font-black tabular mt-1 focus:text-white"
        value={value || 0}
        onChange={(e) => onChange(parseInt(e.target.value) || 0)}
      />
    </div>
  );
}
const inpSmall = "bg-zinc-950 border border-zinc-800 px-2 py-1 text-sm focus:outline-none focus:border-[#007AFF] font-mono";
