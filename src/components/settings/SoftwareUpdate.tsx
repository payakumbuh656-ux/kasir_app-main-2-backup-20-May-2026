import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";

const APP_VERSION = "1.0.0";

type Phase = "idle" | "checking" | "available" | "latest" | "downloading" | "ready" | "error";

export default function SoftwareUpdate() {
  // Only the desktop (EXE) build has the updater; web and APK must not touch it.
  const updater = typeof window !== "undefined" ? window.electron?.updater : undefined;
  const platform = updater ? "Desktop (EXE)" : Capacitor.isNativePlatform() ? "Android (APK)" : "Web";

  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!updater) return;
    updater.onChecking(() => setPhase("checking"));
    updater.onUpdateAvailable((info) => {
      setPhase("available");
      setMessage(info?.version ? `Versi ${info.version} tersedia.` : "Versi baru tersedia.");
    });
    updater.onNoUpdate(() => setPhase("latest"));
    updater.onProgress((p) => {
      setPhase("downloading");
      setProgress(Math.round(p?.percent ?? 0));
    });
    updater.onDownloaded(() => setPhase("ready"));
    updater.onError((text) => {
      setPhase("error");
      setMessage(text || "Gagal memeriksa pembaruan.");
    });
    return () => updater.removeAllListeners();
  }, [updater]);

  async function run(action: () => Promise<unknown>) {
    try {
      await action();
    } catch (error) {
      setPhase("error");
      setMessage(error instanceof Error ? error.message : "Gagal memeriksa pembaruan.");
    }
  }

  const statusText: Record<Phase, string> = {
    idle: "Belum diperiksa.",
    checking: "Memeriksa pembaruan…",
    available: message,
    latest: "Anda sudah memakai versi terbaru.",
    downloading: `Mengunduh pembaruan… ${progress}%`,
    ready: "Pembaruan siap dipasang.",
    error: message,
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Software Update</h2>
            <p className="mt-1 text-sm text-slate-500">Versi aplikasi dan pembaruan.</p>
          </div>
          <div className="text-right">
            <div className="text-sm font-bold text-slate-900">v{APP_VERSION}</div>
            <div className="text-xs text-slate-500">{platform}</div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        {updater ? (
          <>
            <div className="text-sm font-semibold text-slate-700">Status</div>
            <p className={`mt-1 text-sm ${phase === "error" ? "text-red-600" : "text-slate-600"}`}>{statusText[phase]}</p>

            {phase === "downloading" && (
              <div className="mt-3 h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-indigo-600" style={{ width: `${progress}%` }} />
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              {phase === "available" ? (
                <button onClick={() => run(updater.download)} className="ui-btn-primary">
                  Unduh pembaruan
                </button>
              ) : phase === "ready" ? (
                <button onClick={() => run(updater.install)} className="ui-btn-primary">
                  Pasang & mulai ulang
                </button>
              ) : (
                <button
                  onClick={() => run(updater.check)}
                  disabled={phase === "checking" || phase === "downloading"}
                  className="ui-btn-primary"
                >
                  Periksa pembaruan
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="text-sm font-semibold text-slate-700">Pembaruan otomatis</div>
            <p className="mt-1 text-sm text-slate-600">
              {platform === "Web"
                ? "Versi web selalu memakai versi terbaru. Muat ulang halaman untuk mendapatkan pembaruan."
                : "Pembaruan aplikasi Android dipasang dari file APK terbaru yang diberikan IndoTech."}
            </p>
            {platform === "Web" && (
              <button onClick={() => window.location.reload()} className="ui-btn-outline mt-5">
                Muat ulang
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
