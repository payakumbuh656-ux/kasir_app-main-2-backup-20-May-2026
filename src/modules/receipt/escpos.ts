import type { ReceiptData } from "./receiptTypes";
import { formatPaymentMethod } from "./receiptUtils";

/**
 * Receipt -> plain thermal lines -> ESC/POS bytes.
 * One layout feeds every printer path (Bluetooth, RawBT, Android APK, Electron EXE),
 * so the receipt looks the same everywhere. 58mm paper = 32 columns (font A).
 */
export interface ReceiptLine {
  text: string;
  align?: "left" | "center" | "right";
  bold?: boolean;
  double?: boolean;
}

export const COLUMNS_58MM = 32;

const money = (value: number) => `Rp${Math.round(Number(value) || 0).toLocaleString("id-ID")}`;

/** Thermal printers only know ASCII reliably: strip accents and replace the rest. */
export function toAscii(value: string): string {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[  ]/g, " ")
    .replace(/[×]/g, "x")
    .replace(/[^\x20-\x7e]/g, "?");
}

function wrap(text: string, width: number): string[] {
  const words = toAscii(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (let word of words) {
    while (word.length > width) {
      if (current) lines.push(current), (current = "");
      lines.push(word.slice(0, width));
      word = word.slice(width);
    }
    if (!word) continue;
    if (!current) current = word;
    else if (current.length + 1 + word.length <= width) current += ` ${word}`;
    else lines.push(current), (current = word);
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

/** Left text + right text on one row; the left side wraps if both do not fit. */
function row(left: string, right: string, width: number, bold = false): ReceiptLine[] {
  const r = toAscii(right);
  const room = Math.max(1, width - r.length - 1);
  const lefts = wrap(left, room);
  return lefts.map((part, index) => ({
    text: index === lefts.length - 1 ? part.padEnd(width - r.length) + r : part,
    bold,
  }));
}

export function buildReceiptLines(receipt: ReceiptData, width = COLUMNS_58MM): ReceiptLine[] {
  const divider: ReceiptLine = { text: "-".repeat(width) };
  const lines: ReceiptLine[] = [];
  const center = (text?: string, extra: Partial<ReceiptLine> = {}) =>
    text && wrap(text, extra.double ? Math.floor(width / 2) : width).forEach((part) => lines.push({ text: part, align: "center", ...extra }));

  center(receipt.store.name, { bold: true, double: true });
  center(receipt.store.address);
  center(receipt.store.phone);
  center(receipt.store.email);
  if (receipt.store.npwp) center(`NPWP ${receipt.store.npwp}`);
  lines.push(divider);

  const date = receipt.transactionDate;
  const pad = (n: number) => String(n).padStart(2, "0");
  const when = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  lines.push(...row("No", receipt.invoiceNo, width));
  lines.push(...row("Tanggal", when, width));
  lines.push(...row("Kasir", receipt.cashier.name, width));
  lines.push(divider);

  for (const item of receipt.items) {
    wrap(item.name, width).forEach((part) => lines.push({ text: part }));
    lines.push(...row(`  ${item.quantity} x ${money(item.unitPrice)}`, money(item.total), width));
  }
  lines.push(divider);

  if (receipt.totals.discount) lines.push(...row("Diskon", `-${money(receipt.totals.discount)}`, width));
  if (receipt.totals.tax) lines.push(...row("Pajak", money(receipt.totals.tax), width));
  lines.push(...row("TOTAL", money(receipt.totals.total), width, true));
  lines.push(...row(formatPaymentMethod(receipt.payment.method), money(receipt.payment.paidAmount), width));
  if (receipt.payment.changeAmount) lines.push(...row("Kembalian", money(receipt.payment.changeAmount), width));
  lines.push(divider);

  (receipt.footer ?? []).filter(Boolean).forEach((line) => center(line));
  return lines;
}

const ESC = 0x1b;
const GS = 0x1d;

export function encodeEscPos(lines: ReceiptLine[], feedLines = 3): Uint8Array {
  const bytes: number[] = [ESC, 0x40]; // init
  const align = { left: 0, center: 1, right: 2 };
  for (const line of lines) {
    bytes.push(ESC, 0x61, align[line.align ?? "left"]);
    bytes.push(ESC, 0x45, line.bold ? 1 : 0);
    bytes.push(GS, 0x21, line.double ? 0x11 : 0x00);
    for (const char of toAscii(line.text)) bytes.push(char.charCodeAt(0));
    bytes.push(0x0a);
  }
  bytes.push(ESC, 0x61, 0, ESC, 0x45, 0, GS, 0x21, 0);
  bytes.push(ESC, 0x64, Math.max(0, Math.min(10, feedLines))); // feed
  bytes.push(GS, 0x56, 0x42, 0x00); // partial cut (ignored by printers without cutter)
  return Uint8Array.from(bytes);
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary);
}

export function testReceipt(storeName: string): ReceiptData {
  return {
    invoiceNo: "TES-PRINT",
    transactionDate: new Date(),
    store: { name: storeName || "IndoTech POS" },
    cashier: { name: "Tes Printer" },
    items: [{ id: "1", name: "Contoh barang dengan nama yang cukup panjang", quantity: 2, unitPrice: 12500, total: 25000 }],
    totals: { subtotal: 25000, discount: 0, tax: 0, total: 25000 },
    payment: { method: "cash", paidAmount: 50000, changeAmount: 25000 },
    footer: ["Printer siap digunakan", "IndoTech POS"],
  };
}
