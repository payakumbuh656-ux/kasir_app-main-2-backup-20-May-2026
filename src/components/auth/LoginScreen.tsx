import { useState } from "react";
import { BarChart3, Boxes, Cloud, Printer, ShieldCheck, ShoppingCart, Zap } from "lucide-react";

interface LoginScreenProps {
  onGoogleLogin: () => Promise<void> | void;
}

const FEATURES = [
  { icon: Zap, title: "Kasir super cepat", text: "Scan barcode, bayar tunai, QRIS, atau transfer dalam hitungan detik." },
  { icon: Boxes, title: "Stok real-time", text: "Stok, restock, dan riwayat pergerakan barang selalu sinkron." },
  { icon: BarChart3, title: "Laporan & kas harian", text: "Pantau omzet, keuntungan, dan arus kas dari mana saja." },
  { icon: Printer, title: "Struk thermal 58mm", text: "Cetak langsung ke printer Bluetooth, USB, atau dari browser." },
];

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5z" />
    </svg>
  );
}

export default function LoginScreen({ onGoogleLogin }: LoginScreenProps) {
  const [busy, setBusy] = useState(false);

  const login = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onGoogleLogin();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 font-sans">
      {/* Brand panel */}
      <aside className="relative hidden lg:flex lg:w-[55%] overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 text-white">
        <div className="absolute -top-32 -left-32 w-[28rem] h-[28rem] rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-[-10rem] right-[-6rem] w-[30rem] h-[30rem] rounded-full bg-violet-400/30 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />

        <div className="relative z-10 flex flex-col justify-between gap-10 w-full p-12 xl:p-16">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center ring-1 ring-white/25">
              <ShoppingCart size={22} />
            </div>
            <div>
              <div className="font-black tracking-tight text-lg leading-none">IndoTech POS</div>
              <div className="text-xs text-indigo-200 mt-1">by IndoTech Programming</div>
            </div>
          </div>

          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 ring-1 ring-white/20 px-3 py-1 text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Sistem kasir untuk retail, apotek & minimarket
            </span>
            <h1 className="mt-6 text-4xl xl:text-5xl font-black leading-[1.1] tracking-tight">
              Kelola toko lebih cepat, rapi, dan terkendali.
            </h1>
            <p className="mt-4 text-indigo-100/90 text-base leading-relaxed">
              Satu sistem untuk penjualan, stok, kas, dan laporan. Bisa dipakai di web, tablet Android, maupun komputer kasir.
            </p>

            <div className="mt-10 grid grid-cols-2 gap-4">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl bg-white/[0.08] ring-1 ring-white/15 p-4 backdrop-blur-sm">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center mb-3">
                    <Icon size={18} />
                  </div>
                  <div className="font-bold text-sm">{title}</div>
                  <div className="text-xs text-indigo-100/80 mt-1 leading-relaxed">{text}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-xs text-indigo-200/80">© {new Date().getFullYear()} IndoTech POS. All rights reserved.</div>
        </div>
      </aside>

      {/* Sign-in panel */}
      <main className="flex-1 flex items-center justify-center p-6 sm:p-10 relative">
        <div className="absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-indigo-100/70 to-transparent lg:hidden" />

        <div className="relative w-full max-w-md">
          <div className="lg:hidden flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-xl shadow-indigo-200">
              <ShoppingCart size={30} />
            </div>
            <div className="mt-4 font-black text-2xl text-slate-900 tracking-tight">IndoTech POS</div>
            <div className="text-sm text-slate-500">Sistem Kasir Pintar & Terintegrasi</div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-20px_rgba(79,70,229,0.25)] p-8 sm:p-10">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Selamat datang 👋</h2>
              <p className="mt-2 text-sm text-slate-500 leading-relaxed">
                Masuk dengan akun Google pemilik toko untuk membuka sistem kasir Anda.
              </p>
            </div>

            <button
              type="button"
              onClick={login}
              disabled={busy}
              className="mt-8 w-full h-14 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-400 active:scale-[0.99] text-slate-800 font-bold flex items-center justify-center gap-3 transition-all shadow-sm disabled:opacity-60 disabled:cursor-wait"
            >
              {busy ? (
                <span className="w-5 h-5 rounded-full border-2 border-slate-300 border-t-indigo-600 animate-spin" />
              ) : (
                <GoogleLogo />
              )}
              <span>{busy ? "Menghubungkan..." : "Masuk dengan Google"}</span>
            </button>

            <div className="mt-8 grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600">
                <ShieldCheck size={16} className="text-emerald-600 shrink-0" /> Login aman Google
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600">
                <Cloud size={16} className="text-indigo-600 shrink-0" /> Data tersinkron cloud
              </div>
            </div>

            <p className="mt-8 text-[11px] text-slate-400 leading-relaxed text-center">
              Staf kasir masuk dengan PIN setelah pemilik toko login di perangkat ini.
            </p>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Butuh bantuan? Hubungi tim IndoTech untuk aktivasi & dukungan.
          </p>
        </div>
      </main>
    </div>
  );
}
