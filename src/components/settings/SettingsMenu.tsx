import React from "react";

import type { SettingsTab } from "../../types/settings";
import { SETTINGS_MENUS } from "./settingsMenus";

interface SettingsMenuProps {
  settingsTab: SettingsTab;
  setSettingsTab: React.Dispatch<React.SetStateAction<SettingsTab>>;
}

export default function SettingsMenu({
  settingsTab,
  setSettingsTab,
}: SettingsMenuProps) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
      {SETTINGS_MENUS.map((menu) => {
        const Icon = menu.icon;
        const active = settingsTab === menu.id;

        return (
          <button
            key={menu.id}
            type="button"
            onClick={() => setSettingsTab(menu.id)}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
              active ? "border-indigo-500 bg-indigo-50" : "border-slate-200 bg-white hover:border-indigo-300"
            }`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"
              }`}
            >
              <Icon size={18} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-bold text-slate-800">{menu.title}</span>
              <span className="block truncate text-xs text-slate-500">{menu.subtitle}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
