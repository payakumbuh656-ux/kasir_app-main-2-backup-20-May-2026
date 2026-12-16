import { useEffect, useMemo, useState } from "react";
import { Bluetooth, CheckCircle2, Printer, RefreshCw } from "lucide-react";
import { PrinterService } from "../../modules/receipt/printer/PrinterService";
import {
  availableModes,
  getPrinterConfig,
  savePrinterConfig,
  type PrinterConfig,
} from "../../modules/receipt/printer/printerConfig";
import { connectBle, ThermalPrinter } from "../../modules/receipt/printer/drivers";
import { buildReceiptLines, testReceipt } from "../../modules/receipt/escpos";
import { useReceiptConfig } from "../../modules/receipt/receiptConfig";

interface PrinterSettingsProps {
  darkMode: boolean;
}

type Device = { id: string; label: string };

export default function PrinterSettings({ darkMode }: PrinterSettingsProps) {
  const modes = useMemo(availableModes, []);
  const [config, setConfig] = useState<PrinterConfig>(getPrinterConfig);
  const [devices, setDevices] = useState<Device[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (patch: Partial<PrinterConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    savePrinterConfig(next);
  };

  const loadDevices = async () => {
    setMessage(null);
    try {
      if (config.mode === "electron") {
        const list = await PrinterService.getPrinters();
        setDevices(list.map((p: any) => ({ id: p.name, label: p.displayName || p.name })));
      } else if (config.mode === "android") {
        const { devices } = await ThermalPrinter.listPaired();
        setDevices(devices.map((d) => ({ id: d.address, label: `${d.name} (${d.address})` })));
      } else setDevices([]);
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "Gagal memuat printer." });
    }
  };

  useEffect(() => {
    loadDevices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.mode]);

  const pairBle = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const name = await connectBle(true);
      update({ deviceLabel: name });
      setMessage({ ok: true, text: `Terhubung ke ${name}.` });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "Gagal menghubungkan printer." });
    } finally {
      setBusy(false);
    }
  };

  const testPrint = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await PrinterService.print(testReceipt(localStorage.getItem("indotech_store_name") || "IndoTech POS"), config);
      setMessage({ ok: true, text: "Tes cetak terkirim ke printer." });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "Tes cetak gagal." });
    } finally {
      setBusy(false);
    }
  };

  const receiptConfig = useReceiptConfig();
  const preview = useMemo(
    () => buildReceiptLines(testReceipt(localStorage.getItem("indotech_store_name") || "IndoTech POS"), receiptConfig),
    [receiptConfig]
  );
  const card = darkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 shadow-sm";
  const muted = darkMode ? "text-slate-400" : "text-slate-500";
  const needsDevice = config.mode === "electron" || config.mode === "android";

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_300px] max-w-5xl">
      <div className={`rounded-3xl border p-4 md:p-6 xl:p-8 space-y-6 ${card}`}>
        <div>
          <h3 className="text-lg font-black">Printer Struk</h3>
          <p className={`text-sm mt-1 ${muted}`}>Kertas 58mm. Pengaturan ini disimpan di perangkat ini saja.</p>
        </div>

        <div className="space-y-3">
          <label className="block text-sm font-bold">Cara mencetak</label>
          {modes.map((item) => (
            <button
              key={item.mode}
              type="button"
              onClick={() => update({ mode: item.mode, device: undefined, deviceLabel: undefined })}
              className={`w-full text-left rounded-2xl border px-4 py-3 transition-all ${
                config.mode === item.mode
                  ? "border-indigo-500 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-200"
                  : darkMode
                    ? "border-slate-700 hover:border-slate-500"
                    : "border-slate-200 hover:border-indigo-300"
              }`}
            >
              <div className="font-bold flex items-center gap-2">
                {config.mode === item.mode && <CheckCircle2 size={16} className="text-indigo-600" />}
                {item.label}
              </div>
              <div className={`text-xs mt-1 ${config.mode === item.mode ? "text-indigo-700" : muted}`}>{item.hint}</div>
            </button>
          ))}
        </div>

        {needsDevice && (
          <div>
            <label className="block text-sm font-bold mb-2">Pilih printer</label>
            <div className="flex gap-2">
              <select
                value={config.device ?? ""}
                onChange={(e) =>
                  update({ device: e.target.value, deviceLabel: devices.find((d) => d.id === e.target.value)?.label })
                }
                className="flex-1 px-4 py-3 border border-slate-200 rounded-xl text-slate-900"
              >
                <option value="">
                  {config.mode === "electron" ? "Printer default sistem" : "-- Pilih printer yang sudah di-pair --"}
                </option>
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
              <button type="button" onClick={loadDevices} className="px-4 rounded-xl border border-slate-200" title="Muat ulang">
                <RefreshCw size={16} />
              </button>
            </div>
            {config.mode === "android" && (
              <p className={`text-xs mt-2 ${muted}`}>Belum ada? Pair printer dulu di Pengaturan Bluetooth Android.</p>
            )}
          </div>
        )}

        {config.mode === "bluetooth" && (
          <button
            type="button"
            onClick={pairBle}
            disabled={busy}
            className="w-full py-3 rounded-xl border border-indigo-200 text-indigo-700 font-bold flex items-center justify-center gap-2"
          >
            <Bluetooth size={16} /> {config.deviceLabel ? `Ganti printer (${config.deviceLabel})` : "Hubungkan printer Bluetooth"}
          </button>
        )}

        <div>
          <label className="block text-sm font-bold mb-2">Jarak kertas setelah cetak: {config.feedLines} baris</label>
          <input
            type="range"
            min={0}
            max={8}
            value={config.feedLines}
            onChange={(e) => update({ feedLines: Number(e.target.value) })}
            className="w-full accent-indigo-600"
          />
        </div>

        {message && (
          <div
            className={`rounded-xl px-4 py-3 text-sm font-semibold ${
              message.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
            }`}
          >
            {message.text}
          </div>
        )}

        <button
          type="button"
          onClick={testPrint}
          disabled={busy}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Printer size={16} /> {busy ? "Mengirim..." : "Tes Cetak"}
        </button>
      </div>

      <div className={`rounded-3xl border p-4 ${card}`}>
        <p className={`text-xs font-bold uppercase tracking-wider mb-3 ${muted}`}>Pratinjau {receiptConfig.paper} mm · atur isi di menu Struk</p>
        <div className="bg-white text-black rounded-lg p-3 font-mono text-[11px] leading-tight shadow-inner overflow-x-auto">
          {preview.map((line, index) => (
            <div
              key={index}
              className={`whitespace-pre ${line.bold ? "font-bold" : ""} ${line.double ? "text-[14px]" : ""}`}
              style={{ textAlign: line.align ?? "left" }}
            >
              {line.text || " "}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
