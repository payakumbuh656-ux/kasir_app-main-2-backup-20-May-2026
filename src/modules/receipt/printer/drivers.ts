import { getReceiptConfig } from "../receiptConfig";
import { registerPlugin } from "@capacitor/core";
import { toBase64, type ReceiptLine } from "../escpos";

/* ---------------- RawBT (Android browser) ---------------- */
export function printRawBt(bytes: Uint8Array) {
  // RawBT registers the rawbt: scheme and prints the ESC/POS bytes to its selected printer.
  window.location.href = `rawbt:base64,${toBase64(bytes)}`;
}

/* ---------------- Web Bluetooth (BLE) ---------------- */
// Services used by common 58mm BLE thermal printers.
const BLE_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
];

let bleCharacteristic: any = null;
let bleDevice: any = null;

async function findWritable(server: any) {
  for (const uuid of BLE_SERVICES) {
    try {
      const service = await server.getPrimaryService(uuid);
      for (const characteristic of await service.getCharacteristics()) {
        if (characteristic.properties.write || characteristic.properties.writeWithoutResponse) return characteristic;
      }
    } catch {
      /* service not on this printer */
    }
  }
  throw new Error("Printer Bluetooth tidak dikenali. Coba mode RawBT atau dialog print.");
}

/** Must be called from a click (browser rule). Returns the printer name. */
export async function connectBle(forcePick = false): Promise<string> {
  const bluetooth = (navigator as any).bluetooth;
  if (!bleDevice || forcePick) {
    bleDevice = await bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: BLE_SERVICES });
    bleCharacteristic = null;
  }
  if (!bleCharacteristic || !bleDevice.gatt.connected) {
    const server = await bleDevice.gatt.connect();
    bleCharacteristic = await findWritable(server);
  }
  return bleDevice.name || "Printer Bluetooth";
}

export async function printBle(bytes: Uint8Array) {
  await connectBle();
  const chunk = 180;
  for (let i = 0; i < bytes.length; i += chunk) {
    const part = bytes.slice(i, i + chunk);
    if (bleCharacteristic.properties.writeWithoutResponse) await bleCharacteristic.writeValueWithoutResponse(part);
    else await bleCharacteristic.writeValue(part);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

/* ---------------- Android APK (native plugin) ---------------- */
interface ThermalPrinterPlugin {
  listPaired(): Promise<{ devices: { name: string; address: string }[] }>;
  print(options: { address: string; data: string }): Promise<void>;
}
export const ThermalPrinter = registerPlugin<ThermalPrinterPlugin>("ThermalPrinter");

export async function printAndroid(address: string | undefined, bytes: Uint8Array) {
  if (!address) throw new Error("Pilih printer Bluetooth dulu di Pengaturan > Printer.");
  await ThermalPrinter.print({ address, data: toBase64(bytes) });
}

/* ---------------- Electron EXE ---------------- */
const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function receiptHtml(lines: ReceiptLine[], paper: 58 | 80 = getReceiptConfig().paper): string {
  const body = lines
    .map((line) => {
      const style = [
        `text-align:${line.align ?? "left"}`,
        line.bold ? "font-weight:700" : "",
        line.double ? "font-size:16px" : "",
      ].join(";");
      return `<div style="${style}">${escapeHtml(line.text) || "&nbsp;"}</div>`;
    })
    .join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page{size:${paper}mm auto;margin:0}html,body{margin:0;padding:0}
body{width:${paper === 80 ? 72 : 48}mm;padding:0 2mm;font:11px/1.25 "Courier New",monospace;white-space:pre;color:#000}
</style></head><body>${body}<div style="height:12mm"></div></body></html>`;
}

export async function printElectron(deviceName: string | undefined, lines: ReceiptLine[]) {
  const result = await window.electron.printer.printReceipt?.({ deviceName, html: receiptHtml(lines) });
  if (!result?.ok) throw new Error(result?.error || "Gagal mencetak ke printer.");
}
