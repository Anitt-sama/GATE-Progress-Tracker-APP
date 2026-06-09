import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster } from "@/components/ui/sonner";
import AppLayout from "@/layout/AppLayout";
import Dashboard from "@/pages/Dashboard";
import Subjects from "@/pages/Subjects";
import DailyLog from "@/pages/DailyLog";
import PYQ from "@/pages/PYQ";
import Revision from "@/pages/Revision";
import MockTests from "@/pages/MockTests";
import Analytics from "@/pages/Analytics";
import Settings from "@/pages/Settings";
import "@/App.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    // Seed default subjects on first load (idempotent)
    (async () => {
      try {
        await axios.post(`${API}/seed`);
      } catch (e) {
        console.error("seed failed", e);
      } finally {
        setBootstrapping(false);
      }
    })();
    // Force dark mode (designer's choice)
    document.documentElement.classList.add("dark");
  }, []);

  if (bootstrapping) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] text-zinc-400 font-mono text-sm">
        Initializing GATE 2027 Tracker…
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/log" element={<DailyLog />} />
          <Route path="/pyq" element={<PYQ />} />
          <Route path="/revision" element={<Revision />} />
          <Route path="/mocks" element={<MockTests />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <Toaster theme="dark" position="top-right" />
    </BrowserRouter>
  );
}

export default App;
