import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

declare const __APP_BUILD__: string;

const CHECK_EVERY_MS = 10 * 60 * 1000;

/**
 * Tells a long-open tab that a newer version was deployed. It never reloads on its
 * own (a cashier may be mid-sale); the user taps "Muat ulang" when ready.
 */
export default function UpdateBanner() {
  const [hasUpdate, setHasUpdate] = useState(false);

  useEffect(() => {
    if (!/^https?:$/.test(location.protocol) || __APP_BUILD__ === "dev") return;
    let active = true;
    const check = async () => {
      try {
        const res = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const { build } = await res.json();
        if (active && build && build !== __APP_BUILD__) setHasUpdate(true);
      } catch {
        /* offline: try again later */
      }
    };
    const onVisible = () => document.visibilityState === "visible" && check();
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", onVisible);
    check();
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!hasUpdate) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-3 rounded-xl bg-slate-900 text-white pl-4 pr-2 py-2 shadow-lg text-sm">
      <span>Versi baru IndoTech POS tersedia.</span>
      <button
        onClick={() => location.reload()}
        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 font-semibold"
      >
        <RefreshCw size={14} /> Muat ulang
      </button>
    </div>
  );
}
