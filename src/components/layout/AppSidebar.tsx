import { setTheme, useTheme } from "../../lib/theme";
import { useEffect, useState, type ComponentType } from "react";
import {
  ChevronsLeft,
  ChevronsRight,
  History,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
  Package,
  PieChart,
  Settings,
} from "lucide-react";

export type AppView = "pos" | "stock" | "history" | "dashboard" | "settings";

interface AppSidebarProps {
  view: string;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
  online: boolean;
  actorName: string;
  isOwner: boolean;
  allowed: Record<AppView, boolean>;
  darkMode?: boolean;
}

const ITEMS: { view: AppView; label: string; icon: ComponentType<{ size?: number }> }[] = [
  { view: "pos", label: "Kasir", icon: LayoutDashboard },
  { view: "stock", label: "Stok Barang", icon: Package },
  { view: "history", label: "Riwayat", icon: History },
  { view: "dashboard", label: "Laporan", icon: PieChart },
  { view: "settings", label: "Pengaturan", icon: Settings },
];

const STORAGE_KEY = "indotech_sidebar_expanded";
const LOGO = "icon-192x192.png";

function initialExpanded() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved !== null) return saved === "1";
  return window.innerWidth >= 1280; // PC open by default, tablet collapsed
}

export default function AppSidebar({
  view,
  onNavigate,
  onLogout,
  online,
  actorName,
  isOwner,
  allowed,
  darkMode,
}: AppSidebarProps) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(initialExpanded);
  const items = ITEMS.filter((item) => allowed[item.view]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, expanded ? "1" : "0");
  }, [expanded]);

  const panel = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200";
  const line = darkMode ? "border-slate-800" : "border-slate-100";
  const idle = darkMode
    ? "text-slate-400 hover:bg-slate-800 hover:text-white"
    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900";
  const row = expanded ? "px-3 py-2.5" : "justify-center py-3";

  return (
    <>
      {/* Tablet & PC */}
      <aside
        className={`hidden md:flex flex-shrink-0 h-dvh sticky top-0 border-r flex-col transition-[width] duration-200 ${panel} ${
          expanded ? "w-56" : "w-[76px]"
        }`}
      >
        <div className={`flex items-center gap-3 h-16 border-b ${line} ${expanded ? "px-4" : "justify-center"}`}>
          <img src={LOGO} alt="IndoTech POS" className="w-9 h-9 rounded-xl object-contain shrink-0" />
          {expanded && (
            <div className="min-w-0">
              <div className="font-extrabold text-[15px] leading-tight text-slate-900 truncate">IndoTech POS</div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className={`w-1.5 h-1.5 rounded-full ${online ? "bg-green-500" : "bg-slate-300"}`} />
                {online ? "Online" : "Offline"}
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {items.map(({ view: target, label, icon: Icon }) => {
            const active = view === target;
            return (
              <button
                key={target}
                type="button"
                onClick={() => onNavigate(target)}
                title={expanded ? undefined : label}
                className={`w-full flex items-center gap-3 rounded-xl text-sm font-semibold transition-colors ${row} ${
                  active ? "bg-indigo-600 text-white" : idle
                }`}
              >
                <Icon size={20} />
                {expanded && <span className="truncate">{label}</span>}
              </button>
            );
          })}
        </nav>

        <div className={`border-t p-3 space-y-1 ${line}`}>
          <div className={`flex items-center gap-3 py-2 ${expanded ? "px-3" : "justify-center"}`} title={actorName}>
            <div
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold ${
                isOwner ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"
              }`}
            >
              {actorName.slice(0, 1).toUpperCase()}
            </div>
            {expanded && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-slate-800">{actorName}</div>
                <div className="text-[11px] text-slate-500">{isOwner ? "Pemilik" : "Operator"}</div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setTheme(theme === "night" ? "day" : "night")}
            title={expanded ? undefined : theme === "night" ? "Mode terang" : "Mode gelap"}
            className={`w-full flex items-center gap-3 rounded-xl text-sm font-semibold transition-colors ${row} ${idle}`}
          >
            {theme === "night" ? <Sun size={20} /> : <Moon size={20} />}
            {expanded && <span>{theme === "night" ? "Mode terang" : "Mode gelap"}</span>}
          </button>

          <button
            type="button"
            onClick={onLogout}
            title={expanded ? undefined : "Keluar"}
            className={`w-full flex items-center gap-3 rounded-xl text-sm font-semibold text-red-500 hover:bg-red-50 transition-colors ${row}`}
          >
            <LogOut size={20} />
            {expanded && <span>Keluar</span>}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            title={expanded ? "Ciutkan menu" : "Buka menu"}
            className={`w-full flex items-center rounded-xl py-2.5 transition-colors ${expanded ? "px-3" : "justify-center"} ${idle}`}
          >
            {expanded ? <ChevronsLeft size={20} /> : <ChevronsRight size={20} />}
          </button>
        </div>
      </aside>

      {/* Phone: bottom navigation */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t flex justify-around px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] ${panel}`}
      >
        {items.map(({ view: target, label, icon: Icon }) => {
          const active = view === target;
          return (
            <button
              key={target}
              type="button"
              onClick={() => onNavigate(target)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 ${active ? "text-indigo-600" : "text-slate-400"}`}
            >
              <Icon size={20} />
              <span className="text-[10px] font-semibold">{label.split(" ")[0]}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
