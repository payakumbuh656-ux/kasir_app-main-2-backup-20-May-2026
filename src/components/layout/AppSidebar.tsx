import type { ComponentType } from "react";
import { History, LayoutDashboard, LogOut, Package, PieChart, Settings, ShoppingCart } from "lucide-react";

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

const ITEMS: { view: AppView; label: string; icon: ComponentType<{ size?: number; strokeWidth?: number }> }[] = [
  { view: "pos", label: "Kasir", icon: LayoutDashboard },
  { view: "stock", label: "Stok", icon: Package },
  { view: "history", label: "Riwayat", icon: History },
  { view: "dashboard", label: "Laporan", icon: PieChart },
  { view: "settings", label: "Setelan", icon: Settings },
];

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
  const items = ITEMS.filter((item) => allowed[item.view]);
  const panel = darkMode ? "bg-slate-900 border-slate-800" : "bg-white border-white/80";

  return (
    <>
      {/* Tablet & PC: floating rail */}
      <aside className="hidden md:flex flex-shrink-0 p-3 pr-0 h-dvh sticky top-0">
        <div className={`w-[84px] h-full rounded-[22px] border shadow-soft flex flex-col items-center py-4 ${panel}`}>
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
            <ShoppingCart size={22} />
          </div>

          <div className="mt-3 flex flex-col items-center gap-1 px-1 text-center">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                online ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${online ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
              {online ? "Online" : "Offline"}
            </span>
            <span
              title={actorName}
              className={`max-w-[72px] truncate text-[10px] font-bold ${isOwner ? "text-violet-600" : "text-slate-500"}`}
            >
              {actorName}
            </span>
          </div>

          <div className="my-3 h-px w-10 bg-slate-200/80" />

          <nav className="flex flex-col items-center gap-1.5 flex-1 w-full px-2">
            {items.map(({ view: target, label, icon: Icon }) => {
              const active = view === target;
              return (
                <button
                  key={target}
                  type="button"
                  onClick={() => onNavigate(target)}
                  title={label}
                  className={`group w-full rounded-2xl py-2.5 flex flex-col items-center gap-1 transition-all ${
                    active
                      ? "bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-md shadow-indigo-500/30"
                      : darkMode
                        ? "text-slate-400 hover:bg-slate-800 hover:text-white"
                        : "text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                  }`}
                >
                  <Icon size={21} strokeWidth={active ? 2.3 : 2} />
                  <span className="text-[10px] font-semibold leading-none">{label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onLogout}
            title="Keluar"
            className="w-[60px] rounded-2xl py-2.5 flex flex-col items-center gap-1 text-rose-400 hover:bg-rose-50 hover:text-rose-600 transition-all"
          >
            <LogOut size={20} />
            <span className="text-[10px] font-semibold leading-none">Keluar</span>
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
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 ${
                active ? "text-indigo-600 bg-indigo-50" : "text-slate-400"
              }`}
            >
              <Icon size={20} />
              <span className="text-[10px] font-semibold">{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
