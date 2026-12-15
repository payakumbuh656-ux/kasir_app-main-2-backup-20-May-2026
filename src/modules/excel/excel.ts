// Excel import/export. exceljs is loaded only when an Excel button is used,
// so the cashier screen stays as light as before.
import type { Product } from "../../types/product";

type ExcelJS = typeof import("exceljs");
type Workbook = import("exceljs").Workbook;
type Worksheet = import("exceljs").Worksheet;

const loadExcel = async (): Promise<ExcelJS> => {
  const mod: any = await import("exceljs");
  return (mod.default ?? mod) as ExcelJS;
};

const BRAND = "FF4F46E5";
const HEADER_TEXT = "FFFFFFFF";
const MONEY = '"Rp" #,##0';

export interface ProductColumn {
  key: keyof ImportedProduct;
  header: string;
  width: number;
  required?: boolean;
  money?: boolean;
  number?: boolean;
  hint: string;
}

export interface ImportedProduct {
  barcode: string;
  name: string;
  category: string;
  unit: string;
  supplier: string;
  modal: number | null;
  price: number | null;
  stock: number | null;
}

export const PRODUCT_COLUMNS: ProductColumn[] = [
  { key: "barcode", header: "Barcode", width: 20, required: true, hint: "Kode unik barang. Dipakai untuk mencocokkan barang yang sudah ada." },
  { key: "name", header: "Nama Barang", width: 40, required: true, hint: "Nama barang seperti yang tampil di kasir." },
  { key: "category", header: "Kategori", width: 18, hint: "Pilih dari daftar atau ketik kategori baru." },
  { key: "unit", header: "Satuan", width: 12, hint: "Contoh: PCS, BOX, STRIP, BOTOL." },
  { key: "supplier", header: "Supplier", width: 24, hint: "Boleh dikosongkan." },
  { key: "modal", header: "Harga Modal", width: 16, money: true, hint: "Angka saja, tanpa Rp dan titik." },
  { key: "price", header: "Harga Jual", width: 16, required: true, money: true, hint: "Angka saja, tanpa Rp dan titik." },
  { key: "stock", header: "Stok", width: 10, number: true, hint: "Barang baru: stok awal. Barang lama: kosongkan agar stok tidak berubah." },
];

function styleHeader(sheet: Worksheet, columns: { header: string; width: number; required?: boolean }[]) {
  sheet.columns = columns.map((column) => ({ header: column.required ? `${column.header} *` : column.header, width: column.width }));
  const header = sheet.getRow(1);
  header.height = 24;
  header.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: HEADER_TEXT } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BRAND } };
    cell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  });
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
}

async function download(workbook: Workbook, fileName: string) {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const safeName = (value: string) => (value || "Toko").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "Toko";

/** Product sheet shared by the template and the export, so an export can be edited and imported back. */
async function productWorkbook(rows: ImportedProduct[], lists: { categories: string[]; units: string[] }, withGuide: boolean) {
  const Excel = await loadExcel();
  const workbook = new Excel.Workbook();
  workbook.creator = "IndoTech POS";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Barang", { properties: { tabColor: { argb: BRAND } } });
  styleHeader(sheet, PRODUCT_COLUMNS);
  PRODUCT_COLUMNS.forEach((column, index) => {
    sheet.getRow(1).getCell(index + 1).note = column.hint;
    if (column.money) sheet.getColumn(index + 1).numFmt = MONEY;
    if (column.number) sheet.getColumn(index + 1).numFmt = "#,##0";
  });
  sheet.getColumn(1).numFmt = "@"; // barcode stays text (keeps leading zeros)

  rows.forEach((row) => sheet.addRow(PRODUCT_COLUMNS.map((column) => row[column.key] ?? null)));

  // Dropdown lists for category and unit (typing a new value is still allowed).
  const listSheet = workbook.addWorksheet("Daftar", { state: "veryHidden" });
  const categories = [...new Set(lists.categories.filter(Boolean))].sort();
  const units = [...new Set(["PCS", ...lists.units.filter(Boolean)])].sort();
  categories.forEach((value, i) => (listSheet.getCell(i + 1, 1).value = value));
  units.forEach((value, i) => (listSheet.getCell(i + 1, 2).value = value));
  const lastRow = Math.max(rows.length + 500, 1000);
  for (let r = 2; r <= lastRow; r++) {
    if (categories.length)
      sheet.getCell(r, 3).dataValidation = {
        type: "list",
        allowBlank: true,
        showErrorMessage: false,
        formulae: [`Daftar!$A$1:$A$${categories.length}`],
      };
    sheet.getCell(r, 4).dataValidation = {
      type: "list",
      allowBlank: true,
      showErrorMessage: false,
      formulae: [`Daftar!$B$1:$B$${units.length}`],
    };
    sheet.getCell(r, 6).dataValidation = { type: "decimal", operator: "greaterThanOrEqual", allowBlank: true, formulae: [0], showErrorMessage: true, errorTitle: "Harga tidak valid", error: "Isi angka 0 atau lebih." };
    sheet.getCell(r, 7).dataValidation = { type: "decimal", operator: "greaterThanOrEqual", allowBlank: true, formulae: [0], showErrorMessage: true, errorTitle: "Harga tidak valid", error: "Isi angka 0 atau lebih." };
    sheet.getCell(r, 8).dataValidation = { type: "whole", operator: "greaterThanOrEqual", allowBlank: true, formulae: [0], showErrorMessage: true, errorTitle: "Stok tidak valid", error: "Isi bilangan bulat 0 atau lebih." };
  }

  if (withGuide) {
    const guide = workbook.addWorksheet("Petunjuk");
    guide.getColumn(1).width = 4;
    guide.getColumn(2).width = 90;
    const lines: [string, boolean?][] = [
      ["Cara mengisi template barang IndoTech POS", true],
      [""],
      ["1. Isi data di sheet \"Barang\". Satu baris = satu barang."],
      ["2. Kolom bertanda * wajib diisi: Barcode, Nama Barang, Harga Jual."],
      ["3. Harga dan stok cukup angka saja, tanpa \"Rp\", titik, atau koma. Contoh: 15000"],
      ["4. Kategori dan Satuan bisa dipilih dari daftar, atau ketik yang baru."],
      ["5. Jika Barcode sudah ada di toko, barang itu akan DIPERBARUI (nama, harga, dll)."],
      ["   Kosongkan kolom Stok untuk barang lama agar stoknya tidak berubah."],
      ["6. Jika Barcode belum ada, barang akan DITAMBAHKAN sebagai barang baru."],
      ["7. Import tidak pernah menghapus barang. Barang yang tidak ada di file tetap aman."],
      ["8. Simpan file, lalu buka IndoTech POS > Stok Barang > Excel > Import."],
      [""],
      ["Tips: export data barang dulu, edit di Excel, lalu import kembali.", true],
    ];
    lines.forEach(([text, bold], i) => {
      const cell = guide.getCell(i + 2, 2);
      cell.value = text;
      cell.font = { bold: !!bold, size: i === 0 ? 14 : 11, color: { argb: i === 0 ? BRAND : "FF1E293B" } };
    });

    const example = workbook.addWorksheet("Contoh");
    styleHeader(example, PRODUCT_COLUMNS);
    [
      ["8991234567890", "Paracetamol 500mg", "Obat", "STRIP", "PT Sumber Sehat", 3500, 5000, 100],
      ["8999999000011", "Aqua 600ml", "Minuman", "BOTOL", "CV Tirta", 2500, 4000, 48],
      ["BRG-0001", "Buku Tulis 38 Lembar", "ATK", "PCS", "", 2000, 3500, 60],
    ].forEach((row) => example.addRow(row));
    example.getColumn(6).numFmt = MONEY;
    example.getColumn(7).numFmt = MONEY;
  }

  return workbook;
}

export async function downloadProductTemplate(lists: { categories: string[]; units: string[] }) {
  const workbook = await productWorkbook([], lists, true);
  await download(workbook, "Template-Barang-IndoTechPOS.xlsx");
}

export async function exportProducts(products: Product[], storeName: string, lists: { categories: string[]; units: string[] }) {
  const rows = [...products]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map<ImportedProduct>((p) => ({
      barcode: p.barcode,
      name: p.name,
      category: p.category || "",
      unit: p.unit || "",
      supplier: p.supplier || "",
      modal: Number(p.modal) || 0,
      price: Number(p.price) || 0,
      stock: Number(p.stock) || 0,
    }));
  const workbook = await productWorkbook(rows, lists, true);
  await download(workbook, `Barang-${safeName(storeName)}-${today()}.xlsx`);
}

/* ---------------- Import ---------------- */

const normalize = (value: string) => value.toLowerCase().replace(/\*/g, "").replace(/[^a-z0-9]/g, "");

const HEADER_ALIASES: Record<string, keyof ImportedProduct> = {
  barcode: "barcode",
  kodebarcode: "barcode",
  kode: "barcode",
  kodebarang: "barcode",
  sku: "barcode",
  namabarang: "name",
  nama: "name",
  namaproduk: "name",
  produk: "name",
  kategori: "category",
  category: "category",
  satuan: "unit",
  unit: "unit",
  supplier: "supplier",
  pemasok: "supplier",
  hargamodal: "modal",
  modal: "modal",
  hargabeli: "modal",
  hargajual: "price",
  harga: "price",
  price: "price",
  stok: "stock",
  stock: "stock",
  stokawal: "stock",
  qty: "stock",
};

function cellText(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "object") {
    const v = value as any;
    if (v.text != null) return String(v.text);
    if (v.result != null) return String(v.result);
    if (Array.isArray(v.richText)) return v.richText.map((part: any) => part.text).join("");
    if (v instanceof Date) return v.toISOString();
  }
  return String(value);
}

function cellNumber(value: unknown): number | null {
  const text = cellText(value).trim();
  if (!text) return null;
  if (typeof value === "number") return value;
  // Accept "Rp 15.000", "15.000", "15,000", "15000"
  const cleaned = text.replace(/rp/i, "").replace(/\s/g, "").replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", ".");
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : NaN;
}

export interface ImportRow {
  row: number;
  data: ImportedProduct;
  errors: string[];
}

export async function readProductFile(file: File): Promise<ImportRow[]> {
  const Excel = await loadExcel();
  const workbook = new Excel.Workbook();
  const buffer = await file.arrayBuffer();
  if (file.name.toLowerCase().endsWith(".csv")) {
    throw new Error("Gunakan file Excel (.xlsx). Untuk CSV, buka di Excel lalu simpan sebagai .xlsx.");
  }
  await workbook.xlsx.load(buffer);
  const sheet = workbook.getWorksheet("Barang") ?? workbook.worksheets.find((ws) => ws.state === "visible");
  if (!sheet) throw new Error("Sheet tidak ditemukan di file ini.");

  const columnMap = new Map<number, keyof ImportedProduct>();
  sheet.getRow(1).eachCell((cell, col) => {
    const key = HEADER_ALIASES[normalize(cellText(cell.value))];
    if (key && ![...columnMap.values()].includes(key)) columnMap.set(col, key);
  });
  const found = new Set(columnMap.values());
  const missing = ["barcode", "name", "price"].filter((key) => !found.has(key as keyof ImportedProduct));
  if (missing.length) {
    const labels = missing.map((key) => PRODUCT_COLUMNS.find((c) => c.key === key)!.header).join(", ");
    throw new Error(`Kolom wajib tidak ditemukan: ${labels}. Pakai template dari tombol "Download Template".`);
  }

  const rows: ImportRow[] = [];
  const seen = new Map<string, number>();
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const data: ImportedProduct = { barcode: "", name: "", category: "", unit: "", supplier: "", modal: null, price: null, stock: null };
    columnMap.forEach((key, col) => {
      const value = row.getCell(col).value;
      if (key === "modal" || key === "price" || key === "stock") (data as any)[key] = cellNumber(value);
      else (data as any)[key] = cellText(value).trim();
    });
    if (!data.barcode && !data.name && data.price == null) return; // empty line

    const errors: string[] = [];
    if (!data.barcode) errors.push("Barcode kosong");
    if (!data.name) errors.push("Nama barang kosong");
    if (data.price == null) errors.push("Harga jual kosong");
    if (Number.isNaN(data.price)) errors.push("Harga jual bukan angka");
    if (Number.isNaN(data.modal)) errors.push("Harga modal bukan angka");
    if (Number.isNaN(data.stock)) errors.push("Stok bukan angka");
    if ((data.price ?? 0) < 0 || (data.modal ?? 0) < 0 || (data.stock ?? 0) < 0) errors.push("Angka tidak boleh minus");
    if (data.barcode) {
      const previous = seen.get(data.barcode.toLowerCase());
      if (previous) errors.push(`Barcode sama dengan baris ${previous}`);
      else seen.set(data.barcode.toLowerCase(), rowNumber);
    }
    data.unit = data.unit.toUpperCase();
    rows.push({ row: rowNumber, data, errors });
  });
  if (!rows.length) throw new Error("File tidak berisi data barang.");
  return rows;
}

/* ---------------- Sales export ---------------- */

export interface SaleForExport {
  invoice: string;
  date: number;
  cashier: string;
  paymentMethod: string;
  status: string;
  subtotalOriginal: number;
  total: number;
  returnedAmount: number;
  items: { name: string; quantity: number; price: number; finalPrice: number; total: number }[];
}

export async function exportSales(sales: SaleForExport[], storeName: string, rangeLabel: string) {
  const Excel = await loadExcel();
  const workbook = new Excel.Workbook();
  workbook.creator = "IndoTech POS";

  const fmtDate = (ms: number) => new Date(ms);

  const summary = workbook.addWorksheet("Transaksi", { properties: { tabColor: { argb: BRAND } } });
  const cols = [
    { header: "No. Invoice", width: 22 },
    { header: "Tanggal", width: 20 },
    { header: "Kasir", width: 18 },
    { header: "Metode", width: 12 },
    { header: "Jumlah Barang", width: 14 },
    { header: "Subtotal", width: 16 },
    { header: "Diskon", width: 14 },
    { header: "Total", width: 16 },
    { header: "Retur", width: 14 },
    { header: "Status", width: 14 },
  ];
  styleHeader(summary, cols);
  sales.forEach((sale) => {
    const qty = sale.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    summary.addRow([
      sale.invoice,
      fmtDate(sale.date),
      sale.cashier,
      sale.paymentMethod,
      qty,
      sale.subtotalOriginal,
      Math.max(0, sale.subtotalOriginal - sale.total),
      sale.total,
      sale.returnedAmount,
      sale.status,
    ]);
  });
  summary.getColumn(2).numFmt = "dd/mm/yyyy hh:mm";
  [6, 7, 8, 9].forEach((c) => (summary.getColumn(c).numFmt = MONEY));
  const totalRow = summary.addRow([
    "TOTAL",
    null,
    null,
    null,
    { formula: `SUM(E2:E${sales.length + 1})` },
    { formula: `SUM(F2:F${sales.length + 1})` },
    { formula: `SUM(G2:G${sales.length + 1})` },
    { formula: `SUM(H2:H${sales.length + 1})` },
    { formula: `SUM(I2:I${sales.length + 1})` },
  ]);
  totalRow.font = { bold: true };
  totalRow.eachCell((cell) => (cell.border = { top: { style: "thin", color: { argb: "FF94A3B8" } } }));

  const detail = workbook.addWorksheet("Detail Barang");
  styleHeader(detail, [
    { header: "No. Invoice", width: 22 },
    { header: "Tanggal", width: 20 },
    { header: "Nama Barang", width: 40 },
    { header: "Qty", width: 8 },
    { header: "Harga", width: 16 },
    { header: "Harga Setelah Diskon", width: 20 },
    { header: "Total", width: 16 },
  ]);
  sales.forEach((sale) =>
    sale.items.forEach((item) =>
      detail.addRow([
        sale.invoice,
        fmtDate(sale.date),
        item.name,
        Number(item.quantity) || 0,
        Number(item.price) || 0,
        Number(item.finalPrice ?? item.price) || 0,
        Number(item.total ?? (item.finalPrice ?? item.price) * item.quantity) || 0,
      ])
    )
  );
  detail.getColumn(2).numFmt = "dd/mm/yyyy hh:mm";
  [5, 6, 7].forEach((c) => (detail.getColumn(c).numFmt = MONEY));

  const info = workbook.addWorksheet("Info");
  info.getColumn(1).width = 18;
  info.getColumn(2).width = 40;
  [
    ["Toko", storeName || "-"],
    ["Periode", rangeLabel],
    ["Jumlah transaksi", sales.length],
    ["Diekspor", new Date()],
  ].forEach((row) => info.addRow(row));
  info.getCell("B4").numFmt = "dd/mm/yyyy hh:mm";
  info.getColumn(1).font = { bold: true };

  await download(workbook, `Penjualan-${safeName(storeName)}-${today()}.xlsx`);
}
