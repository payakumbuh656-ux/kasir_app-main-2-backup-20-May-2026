import { Capacitor } from "@capacitor/core";

/**
 * How this device prints. Stored per device in localStorage (no Firestore reads).
 * - browser:   window.print() dialog. Always works, the safe default for the web app.
 * - rawbt:     Android web: hand ESC/POS to the RawBT app, prints without a dialog.
 * - bluetooth: Web Bluetooth (BLE printers) in Chrome, prints without a dialog.
 * - android:   APK: native Bluetooth (classic/SPP) to a paired printer.
 * - electron:  EXE: silent print to a Windows/macOS printer.
 */
export type PrinterMode = "browser" | "rawbt" | "bluetooth" | "android" | "electron";

export interface PrinterConfig {
  mode: PrinterMode;
  /** Electron printer name, or Android Bluetooth address. */
  device?: string;
  deviceLabel?: string;
  feedLines: number;
}

const KEY = "indotech_printer_config";

export const isElectron = () => typeof window !== "undefined" && !!window.electron;
export const isNativeAndroid = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
export const isAndroidBrowser = () => !isNativeAndroid() && /android/i.test(navigator.userAgent);
export const hasWebBluetooth = () => typeof navigator !== "undefined" && "bluetooth" in navigator;

export function defaultMode(): PrinterMode {
  if (isNativeAndroid()) return "android";
  if (isElectron()) return "electron";
  return "browser";
}

export function availableModes(): { mode: PrinterMode; label: string; hint: string }[] {
  if (isNativeAndroid())
    return [
      { mode: "android", label: "Bluetooth (langsung)", hint: "Cetak langsung ke printer thermal yang sudah di-pair." },
      { mode: "browser", label: "Dialog print Android", hint: "Cadangan: memakai dialog print sistem." },
    ];
  if (isElectron())
    return [
      { mode: "electron", label: "Printer terpasang (langsung)", hint: "Cetak langsung tanpa dialog ke printer yang dipilih." },
      { mode: "browser", label: "Dialog print", hint: "Cadangan: memakai dialog print." },
    ];
  const modes: { mode: PrinterMode; label: string; hint: string }[] = [
    { mode: "browser", label: "Dialog print browser", hint: "Selalu bisa dipakai. Di PC bisa tanpa dialog dengan Chrome --kiosk-printing." },
  ];
  if (isAndroidBrowser())
    modes.push({ mode: "rawbt", label: "RawBT (tanpa dialog)", hint: "Pasang aplikasi RawBT dari Play Store lalu pilih printer di RawBT." });
  if (hasWebBluetooth())
    modes.push({ mode: "bluetooth", label: "Bluetooth BLE (tanpa dialog)", hint: "Untuk printer yang mendukung Bluetooth Low Energy." });
  return modes;
}

export function getPrinterConfig(): PrinterConfig {
  const fallback: PrinterConfig = { mode: defaultMode(), feedLines: 3 };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!saved) return fallback;
    const config = { ...fallback, ...saved } as PrinterConfig;
    // A saved mode from another platform (e.g. copied data) falls back safely.
    return availableModes().some((m) => m.mode === config.mode) ? config : fallback;
  } catch {
    return fallback;
  }
}

export function savePrinterConfig(config: PrinterConfig) {
  localStorage.setItem(KEY, JSON.stringify(config));
}
