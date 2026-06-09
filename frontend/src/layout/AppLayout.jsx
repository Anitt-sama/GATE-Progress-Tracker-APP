import { Outlet, NavLink, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  CalendarClock,
  Target,
  Repeat,
  ClipboardList,
  BarChart3,
  Settings as SettingsIcon,
  Menu,
  X,
} from "lucide-react";
import { getDashboard } from "@/lib/api";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, testId: "nav-dashboard" },
  { to: "/subjects", label: "Subjects", icon: BookOpen, testId: "nav-subjects" },
  { to: "/log", label: "Daily Log", icon: CalendarClock, testId: "nav-log" },
  { to: "/pyq", label: "PYQ Tracker", icon: Target, testId: "nav-pyq" },
  { to: "/revision", label: "Revision", icon: Repeat, testId: "nav-revision" },
  { to: "/mocks", label: "Mock Tests", icon: ClipboardList, testId: "nav-mocks" },
  { to: "/analytics", label: "Analytics", icon: BarChart3, testId: "nav-analytics" },
  { to: "/settings", label: "Settings", icon: SettingsIcon, testId: "nav-settings" },
];

export default function AppLayout() {
  const [days, setDays] = useState(null);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    getDashboard().then((d) => setDays(d.days_to_gate)).catch(() => {});
  }, [location.pathname]);

  useEffect(() => { setOpen(false); }, [location.pathname]);

  return (
    <div className="min-h-screen flex bg-[#0A0A0A] text-white" data-testid="app-shell">
      {/* Sidebar — desktop */}
      <aside className="hidden md:flex w-60 flex-col border-r border-zinc-800 bg-[#0A0A0A] sticky top-0 h-screen">
        <SidebarInner days={days} />
      </aside>

      {/* Sidebar — mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 md:hidden" data-testid="mobile-drawer">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-[#0A0A0A] border-r border-zinc-800 flex flex-col">
            <SidebarInner days={days} onClose={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar — mobile */}
        <header className="md:hidden flex items-center justify-between px-4 h-14 border-b border-zinc-800 bg-[#0A0A0A] sticky top-0 z-30">
          <button
            data-testid="mobile-menu-toggle"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
            className="text-zinc-300 hover:text-white p-2 -ml-2"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="font-display font-black tracking-tighter text-base">
            GATE <span className="text-[#007AFF]">ME</span> 2027
          </div>
          <div className="text-xs font-mono text-zinc-400 tabular">
            {days !== null ? `D-${days}` : "—"}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-[1400px] w-full mx-auto" data-testid="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarInner({ days, onClose }) {
  return (
    <>
      <div className="h-14 md:h-16 flex items-center justify-between px-5 border-b border-zinc-800">
        <div className="font-display font-black tracking-tighter text-lg leading-none">
          GATE <span className="text-[#007AFF]">ME</span>
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-1">2027 / AIR &lt; 250</div>
        </div>
        {onClose && (
          <button data-testid="mobile-menu-close" onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <div className="px-5 py-4 border-b border-zinc-800">
        <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Days to GATE</div>
        <div className="font-display text-3xl font-black tabular mt-1" data-testid="sidebar-days-to-gate">
          {days !== null ? days : "—"}
        </div>
      </div>
      <nav className="flex-1 py-3 px-3 space-y-0.5 overflow-y-auto">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === "/"}
            data-testid={n.testId}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 text-sm transition-colors duration-150 ${
                isActive
                  ? "bg-[#007AFF]/10 text-white border-l-2 border-[#007AFF] pl-[10px]"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-900 border-l-2 border-transparent pl-[10px]"
              }`
            }
          >
            <n.icon className="h-4 w-4" />
            <span className="font-medium">{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="px-5 py-4 border-t border-zinc-800 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
        Personal mentor mode
      </div>
    </>
  );
}
