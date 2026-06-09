import { useEffect, useState } from "react";
import { listSubjects, createSubject, updateSubject, deleteSubject } from "@/lib/api";
import { SectionHeader, StatusBadge, ProgressBar } from "@/components/Primitives";
import { subjectActualProgress, subjectExpectedProgress, statusFromExpectedVsActual, todayISO } from "@/lib/gate";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

const EMPTY = {
  name: "",
  weightage: 5,
  priority: "Medium",
  planned_hours: 50,
  planned_classes: 25,
  hours_completed: 0,
  classes_completed: 0,
  start_date: todayISO(),
  target_date: "2026-09-30",
  notes: "",
  phase: "foundation",
};

export default function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const load = () => listSubjects().then(setSubjects);
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (s) => { setEditing(s); setForm({ ...EMPTY, ...s }); setOpen(true); };

  const save = async () => {
    if (!form.name.trim()) { toast.error("Name required"); return; }
    try {
      if (editing) {
        await updateSubject(editing.id, form);
        toast.success("Subject updated");
      } else {
        await createSubject(form);
        toast.success("Subject added");
      }
      setOpen(false); load();
    } catch (e) { toast.error("Save failed"); }
  };

  const remove = async (s) => {
    if (!window.confirm(`Delete ${s.name}? Logs for this subject will also be removed.`)) return;
    await deleteSubject(s.id);
    toast.success("Subject deleted");
    load();
  };

  return (
    <div className="space-y-6" data-testid="subjects-page">
      <SectionHeader
        kicker="Setup"
        title="Subjects"
        right={
          <button
            data-testid="add-subject-button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-[#007AFF] hover:bg-[#0064D1] text-white px-3 py-2 text-sm font-semibold transition-colors duration-150"
          >
            <Plus className="h-4 w-4" /> Add Subject
          </button>
        }
      />

      <div className="border border-zinc-800 overflow-x-auto">
        <table className="w-full text-sm" data-testid="subjects-table">
          <thead>
            <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
              <th className="text-left px-4 py-3">Subject</th>
              <th className="text-right px-4 py-3">Weight</th>
              <th className="text-left px-4 py-3">Priority</th>
              <th className="text-left px-4 py-3 hidden md:table-cell">Phase</th>
              <th className="text-right px-4 py-3 hidden sm:table-cell">Hours</th>
              <th className="text-left px-4 py-3 w-40">Progress</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((s) => {
              const actual = subjectActualProgress(s);
              const expected = subjectExpectedProgress(s);
              const status = statusFromExpectedVsActual(actual, expected);
              return (
                <tr key={s.id} className="border-b border-zinc-900 hover:bg-zinc-900/50" data-testid={`subject-row-${s.id}`}>
                  <td className="px-4 py-3 cursor-pointer" onClick={() => openEdit(s)}>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-[11px] text-zinc-500 font-mono tabular">{s.start_date} → {s.target_date}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular">{s.weightage}%</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold uppercase tracking-wider ${
                      s.priority === "High" ? "text-danger" : s.priority === "Medium" ? "text-warning" : "text-zinc-400"
                    }`}>{s.priority}</span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell text-xs uppercase tracking-wider text-zinc-400">{s.phase}</td>
                  <td className="px-4 py-3 text-right font-mono tabular hidden sm:table-cell">
                    {s.hours_completed}/{s.planned_hours}
                  </td>
                  <td className="px-4 py-3">
                    <ProgressBar value={actual} status={status} />
                    <div className="text-[10px] font-mono tabular text-zinc-500 mt-1">{Math.round(actual)}%</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={status} label={status === "success" ? "ON TRACK" : status === "warning" ? "BEHIND" : "RISK"} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      data-testid={`delete-subject-${s.id}`}
                      onClick={() => remove(s)}
                      className="text-zinc-500 hover:text-danger p-1"
                      aria-label="Delete subject"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {open && (
        <SubjectModal
          form={form}
          setForm={setForm}
          onSave={save}
          onClose={() => setOpen(false)}
          editing={editing}
        />
      )}
    </div>
  );
}

function SubjectModal({ form, setForm, onSave, onClose, editing }) {
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" data-testid="subject-modal">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 sticky top-0 bg-zinc-900">
          <h3 className="font-display text-lg font-bold">{editing ? "Edit" : "Add"} Subject</h3>
          <button onClick={onClose} data-testid="subject-modal-close" className="text-zinc-400 hover:text-white"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-5 space-y-4">
          <Field label="Name">
            <input data-testid="field-name" className={inp} value={form.name} onChange={e => set("name", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Weightage %">
              <input data-testid="field-weightage" type="number" step="0.1" className={inp} value={form.weightage} onChange={e => set("weightage", parseFloat(e.target.value) || 0)} />
            </Field>
            <Field label="Priority">
              <select data-testid="field-priority" className={inp} value={form.priority} onChange={e => set("priority", e.target.value)}>
                <option>High</option><option>Medium</option><option>Low</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Planned Hours">
              <input data-testid="field-planned-hours" type="number" className={inp} value={form.planned_hours} onChange={e => set("planned_hours", parseFloat(e.target.value) || 0)} />
            </Field>
            <Field label="Planned Classes">
              <input data-testid="field-planned-classes" type="number" className={inp} value={form.planned_classes} onChange={e => set("planned_classes", parseInt(e.target.value) || 0)} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date">
              <input data-testid="field-start-date" type="date" className={inp} value={form.start_date || ""} onChange={e => set("start_date", e.target.value)} />
            </Field>
            <Field label="Target Date">
              <input data-testid="field-target-date" type="date" className={inp} value={form.target_date || ""} onChange={e => set("target_date", e.target.value)} />
            </Field>
          </div>
          <Field label="Phase">
            <select data-testid="field-phase" className={inp} value={form.phase} onChange={e => set("phase", e.target.value)}>
              <option value="foundation">Foundation</option>
              <option value="pyq">PYQ</option>
              <option value="revision">Revision</option>
              <option value="mock">Mock</option>
            </select>
          </Field>
          <Field label="Notes">
            <textarea data-testid="field-notes" rows={3} className={inp + " resize-none"} value={form.notes} onChange={e => set("notes", e.target.value)} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 px-5 py-4 border-t border-zinc-800 sticky bottom-0 bg-zinc-900">
          <button onClick={onClose} className="px-3 py-2 text-sm text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700">Cancel</button>
          <button onClick={onSave} data-testid="subject-modal-save" className="px-3 py-2 text-sm bg-[#007AFF] hover:bg-[#0064D1] text-white font-semibold">Save</button>
        </div>
      </div>
    </div>
  );
}

const inp = "w-full bg-zinc-950 border border-zinc-800 text-sm px-3 py-2 focus:outline-none focus:border-[#007AFF] font-mono tabular";
function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1.5">{label}</span>
      {children}
    </label>
  );
}
