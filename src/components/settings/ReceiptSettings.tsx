import { useEffect, useMemo, useState, type ReactNode } from "react";
import { doc, setDoc } from "firebase/firestore";
import {
  AtSign,
  Check,
  LayoutTemplate,
  ListChecks,
  MapPin,
  MessageSquareText,
  Phone,
  Printer,
  RotateCcw,
  Store,
  Zap,
} from "lucide-react";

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
  { value: "detailed", title: "Detail", hint: "Subtotal, jumlah barang & info hemat" },
];

const TOGGLES: { key: keyof ReceiptConfig; label: string; hint: string }[] = [
  { key: "showInvoice", label: "Nomor nota", hint: "Untuk cek ulang atau retur" },
  { key: "showDate", label: "Tanggal & jam", hint: "Waktu transaksi" },
  { key: "showCashier", label: "Nama kasir", hint: "Siapa yang melayani" },
  { key: "showItemCount", label: "Jumlah barang", hint: "Total jenis dan qty" },
  { key: "showSubtotal", label: "Subtotal", hint: "Sebelum diskon" },
  { key: "showPayment", label: "Bayar & kembalian", hint: "Metode, uang diterima, kembalian" },
  { key: "showLogo", label: "Logo toko", hint: "Hanya untuk cetak lewat dialog print" },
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
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100";
  const label = "mb-1.5 block text-xs font-semibold text-slate-600";

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-4">
        <Section icon={<LayoutTemplate size={18} />} title="Tata letak" hint="Pilih gaya struk yang paling cocok untuk toko Anda.">
          <div className="grid gap-3 sm:grid-cols-3">
            {LAYOUTS.map((layout) => {
              const active = draft.layout === layout.value;
              return (
                <button
                  key={layout.value}
                  type="button"
                  onClick={() => update({ layout: layout.value })}
                  className={`group relative rounded-2xl border-2 p-3 text-left transition ${
                    active ? "border-indigo-500 bg-indigo-50/60" : "border-slate-200 hover:border-indigo-200"
                  }`}
                >
                  {active && (
                    <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}
                  <LayoutThumb layout={layout.value} active={active} />
                  <span className="mt-3 block font-bold text-slate-900">{layout.title}</span>
                  <span className="block text-xs leading-snug text-slate-500">{layout.hint}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {([
              { paper: 58, title: "58 mm", hint: "Printer thermal kecil / Bluetooth" },
              { paper: 80, title: "80 mm", hint: "Printer kasir meja (lebih lebar)" },
            ] as const).map((option) => {
              const active = draft.paper === option.paper;
              return (
                <button
                  key={option.paper}
                  type="button"
                  onClick={() => update({ paper: option.paper })}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${
                    active ? "border-indigo-500 bg-indigo-50/60" : "border-slate-200 hover:border-indigo-200"
                  }`}
                >
                  <span
                    className={`flex h-11 shrink-0 items-end justify-center rounded-md border-2 border-b-0 ${
                      active ? "border-indigo-400 bg-white" : "border-slate-300 bg-white"
                    }`}
                    style={{ width: option.paper === 58 ? 24 : 34 }}
                  >
                    <Printer size={12} className={active ? "mb-1 text-indigo-500" : "mb-1 text-slate-400"} />
                  </span>
                  <span>
                    <span className="block font-bold text-slate-900">Kertas {option.title}</span>
                    <span className="block text-xs text-slate-500">{option.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Section>

        <Section icon={<Store size={18} />} title="Kop struk" hint="Identitas toko yang tercetak di bagian atas.">
          <div className="grid gap-4 md:grid-cols-2">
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
              <IconInput icon={<MapPin size={15} />}>
                <input
                  className={`${input} pl-9`}
                  value={draft.address}
                  placeholder="Jl. Contoh No. 1, Kota"
                  maxLength={120}
                  onChange={(e) => update({ address: e.target.value })}
                />
              </IconInput>
            </div>
            <div>
              <label className={label}>Telepon / WhatsApp</label>
              <IconInput icon={<Phone size={15} />}>
                <input
                  className={`${input} pl-9`}
                  value={draft.phone}
                  placeholder="0812xxxxxxx"
                  maxLength={30}
                  onChange={(e) => update({ phone: e.target.value })}
                />
              </IconInput>
            </div>
            <div>
              <label className={label}>Keterangan tambahan</label>
              <IconInput icon={<AtSign size={15} />}>
                <input
                  className={`${input} pl-9`}
                  value={draft.headerNote}
                  placeholder="IG @namatoko / Cabang"
                  maxLength={60}
                  onChange={(e) => update({ headerNote: e.target.value })}
                />
              </IconInput>
            </div>
          </div>
        </Section>

        <Section icon={<ListChecks size={18} />} title="Isi struk" hint="Tampilkan hanya informasi yang dibutuhkan pelanggan.">
          <div className="grid gap-x-6 sm:grid-cols-2">
            {TOGGLES.map((toggle) => (
              <SwitchRow
                key={toggle.key}
                label={toggle.label}
                hint={toggle.hint}
                checked={Boolean(draft[toggle.key])}
                onChange={(checked) => update({ [toggle.key]: checked } as Partial<ReceiptConfig>)}
              />
            ))}
          </div>
          {draft.showLogo && !storeLogo && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">
              Logo belum diunggah. Unggah dulu di Pengaturan &gt; Toko.
            </p>
          )}
        </Section>

        <Section icon={<MessageSquareText size={18} />} title="Catatan kaki" hint="Pesan di bagian bawah struk, maksimal 3 baris.">
          <div className="space-y-2.5">
            {draft.footer.map((line, index) => (
              <div key={index} className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500">
                  {index + 1}
                </span>
                <input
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
              </div>
            ))}
          </div>
        </Section>

        <Section icon={<Zap size={18} />} title="Otomatisasi" hint="Percepat kerja kasir saat ramai.">
          <SwitchRow
            label="Cetak otomatis"
            hint="Struk langsung dicetak setelah pembayaran berhasil."
            checked={draft.autoPrint}
            onChange={(checked) => update({ autoPrint: checked })}
          />
        </Section>
        <div className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-lg">
          <span className="text-sm text-slate-600">
            {dirty ? (
              <span className="font-semibold text-amber-600">Ada perubahan yang belum disimpan</span>
            ) : (
              "Semua perubahan sudah tersimpan"
            )}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDraft(normalizeReceiptConfig(DEFAULT_RECEIPT_CONFIG))}
              title="Kembali ke pengaturan bawaan"
              className="ui-btn-outline gap-2"
            >
              <RotateCcw size={15} /> Bawaan
            </button>
            <button type="button" onClick={save} disabled={saving || !dirty} className="ui-btn-primary disabled:opacity-50">
              {saving ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </div>
      </div>

      <aside className="xl:sticky xl:top-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-bold text-slate-900">Pratinjau</p>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {LAYOUTS.find((l) => l.value === draft.layout)?.title} · {draft.paper} mm
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl bg-[repeating-linear-gradient(45deg,#f1f5f9,#f1f5f9_10px,#eef2f7_10px,#eef2f7_20px)] px-3 py-5">
            <div className="receipt-paper mx-auto w-fit bg-white px-3 pb-6 pt-4 shadow-md">
              <Receipt receipt={sample} logoUrl={storeLogo} config={draft} />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-400">Contoh transaksi. Hasil cetak sama dengan pratinjau ini.</p>
        </div>
      </aside>

    </div>
  );
}

function Section({ icon, title, hint, children }: { icon: ReactNode; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">{icon}</span>
        <div>
          <h3 className="font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function IconInput({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>
      {children}
    </div>
  );
}

function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 border-b border-slate-100 py-3 text-left last:border-0"
    >
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-indigo-600" : "bg-slate-300"}`}>
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}

/** Tiny sketch of each layout so the choice is visible at a glance. */
function LayoutThumb({ layout, active }: { layout: ReceiptLayout; active: boolean }) {
  const bar = active ? "bg-indigo-300" : "bg-slate-300";
  const dark = active ? "bg-indigo-500" : "bg-slate-400";
  const line = (w: string, cls = bar) => <span className={`block h-1 rounded-full ${cls}`} style={{ width: w }} />;
  const pair = (l: string, key: number) => (
    <span key={key} className="flex justify-between">
      {line(l)}
      {line("22%")}
    </span>
  );
  return (
    <span className="mx-auto flex h-24 w-20 flex-col gap-1.5 rounded-md border border-slate-200 bg-white p-2 shadow-sm">
      <span className="mx-auto">{line("40px", dark)}</span>
      <span className="border-t border-dashed border-slate-300" />
      {layout === "compact" ? (
        [0, 1, 2, 3].map((i) => pair("55%", i))
      ) : (
        [0, 1].map((i) => (
          <span key={i} className="flex flex-col gap-1">
            {line("70%")}
            {pair("40%", i)}
          </span>
        ))
      )}
      {layout === "detailed" && pair("45%", 9)}
      <span className="mt-auto flex justify-between">
        {line("30%", dark)}
        {line("28%", dark)}
      </span>
    </span>
  );
}
