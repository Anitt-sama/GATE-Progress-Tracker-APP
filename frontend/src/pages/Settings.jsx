import { useEffect, useRef, useState } from "react";
import { getSettings, updateSettings, getBackup, restoreBackup, listSubjects, listLogs, listMocks } from "@/lib/api";
import { SectionHeader } from "@/components/Primitives";
import { toast } from "sonner";
import { downloadFile, toCSV } from "@/lib/gate";

export default function Settings() {
  const [s, setS] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => { getSettings().then(setS); }, []);

  if (!s) return null;

  const save = async () => {
    try {
      const updated = await updateSettings({
        gate_date: s.gate_date,
        target_score_min: parseFloat(s.target_score_min) || 0,
        target_score_max: parseFloat(s.target_score_max) || 0,
      });
      setS(updated);
      toast.success("Settings saved");
    } catch { toast.error("Save failed"); }
  };

  const exportJSON = async () => {
    const data = await getBackup();
    downloadFile(`gate-2027-backup-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(data, null, 2), "application/json");
    toast.success("Backup downloaded");
  };

  const exportCSV = async () => {
    const [subjects, logs, mocks] = await Promise.all([listSubjects(), listLogs({ limit: 100000 }), listMocks()]);
    const zipText = [
      "## SUBJECTS",
      toCSV(subjects, ["id","name","weightage","priority","planned_hours","planned_classes","hours_completed","classes_completed","start_date","target_date","phase","foundation_complete"]),
      "",
      "## STUDY LOGS",
      toCSV(logs, ["date","subject_id","hours","classes","questions_solved","topics","notes"]),
      "",
      "## MOCKS",
      toCSV(mocks, ["date","name","score","total_marks","rank","attempted","unattempted","correct","incorrect"]),
    ].join("\n");
    downloadFile(`gate-2027-export-${new Date().toISOString().slice(0,10)}.csv`, zipText, "text/csv");
    toast.success("CSV exported");
  };

  const handleRestoreFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm("Restoring will overwrite all current data. Continue?")) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await restoreBackup(data);
      toast.success("Backup restored. Reloading…");
      setTimeout(() => window.location.reload(), 800);
    } catch (err) {
      toast.error("Invalid backup file");
    }
  };

  return (
    <div className="space-y-8" data-testid="settings-page">
      <SectionHeader kicker="Configuration" title="Settings" />

      <div className="bg-zinc-900 border border-zinc-800 p-5 space-y-4 max-w-xl">
        <Field label="GATE 2027 exam date">
          <input data-testid="settings-gate-date" type="date" className={inp} value={s.gate_date} onChange={e => setS({ ...s, gate_date: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target score min">
            <input data-testid="settings-target-min" type="number" className={inp} value={s.target_score_min} onChange={e => setS({ ...s, target_score_min: e.target.value })} />
          </Field>
          <Field label="Target score max">
            <input data-testid="settings-target-max" type="number" className={inp} value={s.target_score_max} onChange={e => setS({ ...s, target_score_max: e.target.value })} />
          </Field>
        </div>
        <button data-testid="settings-save" onClick={save} className="bg-[#007AFF] hover:bg-[#0064D1] text-white px-3 py-2 text-sm font-semibold">Save Settings</button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 p-5 space-y-4 max-w-xl" data-testid="data-mgmt">
        <h3 className="font-display text-lg font-bold tracking-tight">Data Management</h3>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportJSON} data-testid="export-json" className="px-3 py-2 text-sm border border-zinc-800 hover:border-zinc-600 hover:text-white text-zinc-300">Export JSON Backup</button>
          <button onClick={exportCSV} data-testid="export-csv" className="px-3 py-2 text-sm border border-zinc-800 hover:border-zinc-600 hover:text-white text-zinc-300">Export CSV</button>
          <button onClick={() => fileRef.current?.click()} data-testid="restore-button" className="px-3 py-2 text-sm border border-zinc-800 hover:border-warning text-zinc-300">Restore from JSON</button>
          <input ref={fileRef} data-testid="restore-input" type="file" accept="application/json" className="hidden" onChange={handleRestoreFile} />
        </div>
        <p className="text-xs text-zinc-500">All data is stored in your private database. Use the backup JSON to restore on another device.</p>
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
