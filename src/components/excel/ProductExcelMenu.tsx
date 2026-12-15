import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, FileSpreadsheet, Upload, X } from "lucide-react";
import type { Product } from "../../types/product";
import { downloadProductTemplate, exportProducts, readProductFile } from "../../modules/excel/excel";
import { applyProductImport, planProductImport, type ImportPlan } from "../../modules/excel/productImport";

interface Props {
  userId: string;
  products: Product[];
  storeName: string;
  categories: string[];
  units: string[];
  canImport: boolean;
  notify: (message: string) => void;
}

const rupiah = (value: number | null | undefined) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

export default function ProductExcelMenu({ userId, products, storeName, categories, units, canImport, notify }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [fileName, setFileName] = useState("");
  const [progress, setProgress] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !menuRef.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const lists = { categories, units };

  async function run(label: string, task: () => Promise<void>) {
    setOpen(false);
    setBusy(label);
    try {
      await task();
    } catch (error) {
      console.error("EXCEL", error);
      notify(error instanceof Error ? error.message : "Gagal memproses file Excel.");
    } finally {
      setBusy("");
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    await run("Membaca file…", async () => {
      const rows = await readProductFile(file);
      setFileName(file.name);
      setPlan(planProductImport(rows, products));
    });
    if (fileRef.current) fileRef.current.value = "";
  }

  async function confirmImport() {
    if (!plan) return;
    setBusy("Menyimpan…");
    try {
      const result = await applyProductImport(userId, plan, (done, total) => setProgress(`${done}/${total}`));
      notify(`Import selesai: ${result.created} barang baru, ${result.updated} diperbarui.`);
      setPlan(null);
    } catch (error) {
      console.error("EXCEL import", error);
      notify("Import gagal. Tidak ada data yang dihapus; coba lagi.");
    } finally {
      setBusy("");
      setProgress("");
    }
  }

  const writable = plan ? plan.create.length + plan.update.length : 0;

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          disabled={!!busy}
          className="ui-btn-outline h-full gap-2"
        >
          <FileSpreadsheet size={18} className="text-emerald-600" />
          {busy && !plan ? busy : "Excel"}
          <ChevronDown size={16} className="text-slate-400" />
        </button>

        {open && (
          <div className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
            {canImport && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
              >
                <Upload size={18} className="mt-0.5 text-indigo-600" />
                <span>
                  <span className="block text-sm font-semibold text-slate-800">Import dari Excel</span>
                  <span className="block text-xs text-slate-500">Tambah atau perbarui barang</span>
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => run("Menyiapkan…", () => exportProducts(products, storeName, lists))}
              className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
            >
              <Download size={18} className="mt-0.5 text-indigo-600" />
              <span>
                <span className="block text-sm font-semibold text-slate-800">Export ke Excel</span>
                <span className="block text-xs text-slate-500">{products.length} barang, bisa diedit lalu di-import</span>
              </span>
            </button>
            <div className="my-1 border-t border-slate-100" />
            <button
              type="button"
              onClick={() => run("Menyiapkan…", () => downloadProductTemplate(lists))}
              className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-slate-50"
            >
              <FileSpreadsheet size={18} className="mt-0.5 text-emerald-600" />
              <span>
                <span className="block text-sm font-semibold text-slate-800">Download Template</span>
                <span className="block text-xs text-slate-500">Format kosong + petunjuk + contoh</span>
              </span>
            </button>
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={(event) => onFile(event.target.files?.[0])}
        />
      </div>

      {plan && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/40 p-4">
          <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-slate-900">Periksa sebelum import</h3>
                <p className="truncate text-sm text-slate-500">{fileName}</p>
              </div>
              <button type="button" onClick={() => !busy && setPlan(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
              {[
                { label: "Barang baru", value: plan.create.length, tone: "text-emerald-700" },
                { label: "Diperbarui", value: plan.update.length, tone: "text-indigo-700" },
                { label: "Tidak berubah", value: plan.unchanged, tone: "text-slate-700" },
                { label: "Dilewati (error)", value: plan.invalid.length, tone: plan.invalid.length ? "text-red-600" : "text-slate-700" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-200 p-3">
                  <div className="text-xs text-slate-500">{item.label}</div>
                  <div className={`tabular text-xl font-extrabold ${item.tone}`}>{item.value}</div>
                </div>
              ))}
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-2 text-sm">
              {plan.invalid.length > 0 && (
                <section>
                  <div className="mb-2 font-semibold text-red-600">Baris yang dilewati</div>
                  <ul className="divide-y divide-slate-100 rounded-xl border border-red-100">
                    {plan.invalid.slice(0, 50).map((row) => (
                      <li key={row.row} className="flex gap-3 px-3 py-2">
                        <span className="shrink-0 font-mono text-xs text-slate-400">Baris {row.row}</span>
                        <span className="min-w-0 truncate text-slate-700">{row.data.name || row.data.barcode || "-"}</span>
                        <span className="ml-auto shrink-0 text-xs text-red-600">{row.errors.join(", ")}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {plan.create.length > 0 && (
                <section>
                  <div className="mb-2 font-semibold text-slate-800">Barang baru</div>
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {plan.create.slice(0, 50).map((item) => (
                      <li key={item.barcode} className="flex gap-3 px-3 py-2">
                        <span className="min-w-0 truncate text-slate-800">{item.name}</span>
                        <span className="ml-auto shrink-0 text-xs text-slate-500">
                          {rupiah(item.price)} · stok {item.stock ?? 0}
                        </span>
                      </li>
                    ))}
                    {plan.create.length > 50 && <li className="px-3 py-2 text-xs text-slate-500">+{plan.create.length - 50} lainnya</li>}
                  </ul>
                </section>
              )}

              {plan.update.length > 0 && (
                <section>
                  <div className="mb-2 font-semibold text-slate-800">Barang yang diperbarui</div>
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {plan.update.slice(0, 50).map(({ product, changes }) => (
                      <li key={product.id} className="flex gap-3 px-3 py-2">
                        <span className="min-w-0 truncate text-slate-800">{product.name}</span>
                        <span className="ml-auto shrink-0 text-xs text-slate-500">
                          {[
                            changes.name && "nama",
                            changes.price != null && `harga ${rupiah(product.price)} → ${rupiah(changes.price)}`,
                            changes.modal != null && "modal",
                            changes.stock != null && `stok ${product.stock} → ${changes.stock}`,
                            changes.category && "kategori",
                            changes.unit && "satuan",
                            changes.supplier && "supplier",
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </li>
                    ))}
                    {plan.update.length > 50 && <li className="px-3 py-2 text-xs text-slate-500">+{plan.update.length - 50} lainnya</li>}
                  </ul>
                </section>
              )}

              <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                Import hanya menambah dan memperbarui. Tidak ada barang yang dihapus. Perubahan stok tercatat di riwayat stok.
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 p-5">
              <button type="button" onClick={() => setPlan(null)} disabled={!!busy} className="ui-btn-outline">
                Batal
              </button>
              <button type="button" onClick={confirmImport} disabled={!!busy || writable === 0} className="ui-btn-primary">
                {busy ? `${busy} ${progress}` : writable === 0 ? "Tidak ada perubahan" : `Import ${writable} barang`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
