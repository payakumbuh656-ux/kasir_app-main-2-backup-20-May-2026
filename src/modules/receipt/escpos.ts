import type { ReceiptData } from "./receiptTypes";
import { formatPaymentMethod } from "./receiptUtils";
import { getReceiptConfig, receiptColumns, type ReceiptConfig } from "./receiptConfig";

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

export function buildReceiptLines(
  receipt: ReceiptData,
  config: ReceiptConfig = getReceiptConfig(),
  width = receiptColumns(config.paper)
): ReceiptLine[] {
  const divider: ReceiptLine = { text: "-".repeat(width) };
  const thick: ReceiptLine = { text: "=".repeat(width) };
  const lines: ReceiptLine[] = [];
  const center = (text?: string, extra: Partial<ReceiptLine> = {}) =>
    text && wrap(text, extra.double ? Math.floor(width / 2) : width).forEach((part) => lines.push({ text: part, align: "center", ...extra }));
  const compact = config.layout === "compact";
  const detailed = config.layout === "detailed";

  // Header
  // Double-size text fits half the columns; long names print bold at normal size
  // instead of breaking in the middle of a word.
  const title = toAscii(config.headerName.trim() || receipt.store.name);
  const fitsDouble = title.split(/\s+/).every((word) => word.length <= Math.floor(width / 2));
  center(title, { bold: true, double: !compact && fitsDouble });
  center(config.address.trim() || receipt.store.address);
  center(config.phone.trim() ? `Telp ${config.phone.trim()}` : receipt.store.phone);
  center(config.headerNote.trim());
  lines.push(detailed ? thick : divider);

  // Transaction info
  const date = receipt.transactionDate;
  const pad = (n: number) => String(n).padStart(2, "0");
  const when = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const info: ReceiptLine[] = [];
  if (config.showInvoice) info.push(...row("No", receipt.invoiceNo, width));
  if (config.showDate) info.push(...row("Tanggal", when, width));
  if (config.showCashier) info.push(...row("Kasir", receipt.cashier.name, width));
  if (info.length) lines.push(...info, divider);

  // Items
  for (const item of receipt.items) {
    if (compact) {
      lines.push(...row(`${item.quantity}x ${item.name}`, money(item.total), width));
      continue;
    }
    wrap(item.name, width).forEach((part) => lines.push({ text: part }));
    lines.push(...row(`  ${item.quantity} x ${money(item.unitPrice)}`, money(item.total), width));
  }
  lines.push(divider);

  // Totals
  const quantity = receipt.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  if (config.showItemCount || detailed) lines.push(...row(`${receipt.items.length} jenis, ${quantity} barang`, "", width));
  if (config.showSubtotal || detailed || receipt.totals.discount)
    lines.push(...row("Subtotal", money(receipt.totals.subtotal || receipt.totals.total + (receipt.totals.discount || 0)), width));
  if (receipt.totals.discount) lines.push(...row("Diskon", `-${money(receipt.totals.discount)}`, width));
  if (receipt.totals.tax) lines.push(...row("Pajak", money(receipt.totals.tax), width));
  lines.push(...row("TOTAL", money(receipt.totals.total), width, true));
  if (config.showPayment) {
    lines.push(...row(formatPaymentMethod(receipt.payment.method), money(receipt.payment.paidAmount), width));
    if (receipt.payment.changeAmount) lines.push(...row("Kembalian", money(receipt.payment.changeAmount), width));
  }
  if (detailed && receipt.totals.discount) center(`Anda hemat ${money(receipt.totals.discount)}`, { bold: true });
  lines.push(detailed ? thick : divider);

  // Footer
  const footer = config.footer.map((line) => line.trim()).filter(Boolean);
  (footer.length ? footer : (receipt.footer ?? []).filter(Boolean)).forEach((line) => center(line));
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
    items: [
      { id: "1", name: "Contoh barang dengan nama yang cukup panjang", quantity: 2, unitPrice: 12500, total: 25000 },
      { id: "2", name: "Air mineral 600ml", quantity: 3, unitPrice: 4000, total: 12000 },
    ],
    totals: { subtotal: 37000, discount: 2000, tax: 0, total: 35000 },
    payment: { method: "cash", paidAmount: 50000, changeAmount: 15000 },
    footer: ["Terima kasih telah berbelanja"],
  };
}
