import { useEffect, useMemo, useState } from "react";
import { doc, setDoc } from "firebase/firestore";
import { RotateCcw } from "lucide-react";

import { db } from "../../lib/firebase";
import Receipt from "../../modules/receipt/Receipt";
import { testReceipt } from "../../modules/receipt/escpos";
import {
  DEFAULT_RECEIPT_CONFIG,
  normalizeReceiptConfig,
  setReceiptConfig,
  useReceiptConfig,
  type ReceiptConfig,
  type ReceiptLayout,
} from "../../modules/receipt/receiptConfig";

interface ReceiptSettingsProps {
  userId?: string;
  storeName: string;
  storeLogo: string;
  showToast: (message: string) => void;
}

const LAYOUTS: { value: ReceiptLayout; title: string; hint: string }[] = [
  { value: "classic", title: "Klasik", hint: "Nama barang, lalu qty × harga" },
  { value: "compact", title: "Ringkas", hint: "Satu baris per barang, hemat kertas" },
  { value: "detailed", title: "Detail", hint: "Subtotal, jumlah barang, info hemat" },
];

const TOGGLES: { key: keyof ReceiptConfig; label: string }[] = [
  { key: "showInvoice", label: "Nomor nota" },
  { key: "showDate", label: "Tanggal & jam" },
  { key: "showCashier", label: "Nama kasir" },
  { key: "showItemCount", label: "Jumlah barang" },
  { key: "showSubtotal", label: "Subtotal" },
  { key: "showPayment", label: "Bayar & kembalian" },
  { key: "showLogo", label: "Logo toko (dialog print)" },
];

export default function ReceiptSettings({ userId, storeName, storeLogo, showToast }: ReceiptSettingsProps) {
  const saved = useReceiptConfig();
  const [draft, setDraft] = useState<ReceiptConfig>(saved);
  const [saving, setSaving] = useState(false);

  useEffect(() => setDraft(saved), [saved]);

  const sample = useMemo(() => testReceipt(storeName), [storeName]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const update = (patch: Partial<ReceiptConfig>) => setDraft((prev) => normalizeReceiptConfig({ ...prev, ...patch }));

  const save = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const value = normalizeReceiptConfig(draft);
      setReceiptConfig(value); // this device prints with it right away
      await setDoc(doc(db, "users", userId), { receiptConfig: value }, { merge: true });
      showToast("Pengaturan struk disimpan.");
    } catch (error) {
      console.error("RECEIPT CONFIG", error);
      showToast("Tersimpan di perangkat ini, tapi gagal dikirim ke server. Coba lagi saat online.");
    } finally {
      setSaving(false);
    }
  };

  const input =
    "w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";
  const label = "mb-1.5 block text-xs font-semibold text-slate-600";
  const card = "rounded-2xl border border-slate-200 bg-white p-5";

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-4">
        <section className={card}>
          <h3 className="mb-3 font-bold text-slate-900">Tata letak</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            {LAYOUTS.map((layout) => (
              <button
                key={layout.value}
                type="button"
                onClick={() => update({ layout: layout.value })}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  draft.layout === layout.value ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:border-indigo-300"
                }`}
              >
                <span className="block font-semibold text-slate-900">{layout.title}</span>
                <span className="block text-xs text-slate-500">{layout.hint}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-slate-600">Lebar kertas</span>
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {([58, 80] as const).map((paper) => (
                <button
                  key={paper}
                  type="button"
                  onClick={() => update({ paper })}
                  className={`rounded-lg px-4 py-1.5 text-sm font-semibold ${
                    draft.paper === paper ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"
                  }`}
                >
                  {paper} mm
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className={card}>
          <h3 className="mb-3 font-bold text-slate-900">Kop struk</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className={label}>Nama di struk</label>
              <input
                className={input}
                value={draft.headerName}
                placeholder={storeName || "Nama toko"}
                maxLength={40}
                onChange={(e) => update({ headerName: e.target.value })}
              />
              <p className="mt-1 text-xs text-slate-400">Kosongkan untuk memakai nama toko.</p>
            </div>
            <div className="md:col-span-2">
              <label className={label}>Alamat</label>
              <input
                className={input}
                value={draft.address}
                placeholder="Jl. Contoh No. 1, Kota"
                maxLength={120}
                onChange={(e) => update({ address: e.target.value })}
              />
            </div>
            <div>
              <label className={label}>No. telepon / WhatsApp</label>
              <input
                className={input}
                value={draft.phone}
                placeholder="0812xxxxxxx"
                maxLength={30}
                onChange={(e) => update({ phone: e.target.value })}
              />
            </div>
            <div>
              <label className={label}>Keterangan tambahan</label>
              <input
                className={input}
                value={draft.headerNote}
                placeholder="IG @namatoko / Cabang"
                maxLength={60}
                onChange={(e) => update({ headerNote: e.target.value })}
              />
            </div>
          </div>
        </section>

        <section className={card}>
          <h3 className="mb-3 font-bold text-slate-900">Isi struk</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {TOGGLES.map((toggle) => (
              <label
                key={toggle.key}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              >
                <span className="text-slate-700">{toggle.label}</span>
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-indigo-600"
                  checked={Boolean(draft[toggle.key])}
                  onChange={(e) => update({ [toggle.key]: e.target.checked } as Partial<ReceiptConfig>)}
                />
              </label>
            ))}
          </div>
          {draft.showLogo && !storeLogo && (
            <p className="mt-2 text-xs text-amber-600">Logo belum diunggah. Unggah di Pengaturan &gt; Toko.</p>
          )}
        </section>

        <section className={card}>
          <h3 className="mb-3 font-bold text-slate-900">Catatan kaki</h3>
          <div className="space-y-2">
            {draft.footer.map((line, index) => (
              <input
                key={index}
                className={input}
                value={line}
                maxLength={48}
                placeholder={
                  ["Terima kasih telah berbelanja", "Barang yang sudah dibeli tidak dapat ditukar", "WiFi: namatoko / sandi"][index]
                }
                onChange={(e) => {
                  const footer = [...draft.footer];
                  footer[index] = e.target.value;
                  update({ footer });
                }}
              />
            ))}
          </div>
        </section>

        <section className={card}>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block font-bold text-slate-900">Cetak otomatis</span>
              <span className="block text-sm text-slate-500">Struk langsung dicetak setelah pembayaran berhasil.</span>
            </span>
            <input
              type="checkbox"
              className="h-5 w-5 accent-indigo-600"
              checked={draft.autoPrint}
              onChange={(e) => update({ autoPrint: e.target.checked })}
            />
          </label>
        </section>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={save} disabled={saving || !dirty} className="ui-btn-primary disabled:opacity-60">
            {saving ? "Menyimpan…" : "Simpan pengaturan struk"}
          </button>
          <button
            type="button"
            onClick={() => setDraft(normalizeReceiptConfig(DEFAULT_RECEIPT_CONFIG))}
            className="ui-btn-outline gap-2"
          >
            <RotateCcw size={16} /> Kembali ke bawaan
          </button>
        </div>
      </div>

      <aside className="xl:sticky xl:top-4">
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Pratinjau {draft.paper} mm</p>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100 p-4">
          <div className="mx-auto w-fit bg-white px-3 py-4 shadow-sm">
            <Receipt receipt={sample} logoUrl={storeLogo} config={draft} />
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-400">Contoh transaksi. Tampilan ini sama dengan hasil cetak.</p>
      </aside>
    </div>
  );
}
