import { collection, doc, writeBatch } from "firebase/firestore";
import { withSync } from "../products/productSync";
import { db } from "../../lib/firebase";
import { getCurrentActor } from "../staff/actor";
import type { Product } from "../../types/product";
import type { ImportRow, ImportedProduct } from "./excel";

export interface ImportPlan {
  create: ImportedProduct[];
  update: { product: Product; changes: Partial<Product>; stockBefore: number; stockAfter: number | null }[];
  unchanged: number;
  invalid: ImportRow[];
}

/** Compare file rows with the store's products. Nothing is written here. */
export function planProductImport(rows: ImportRow[], products: Product[]): ImportPlan {
  const byBarcode = new Map(products.map((p) => [String(p.barcode).trim().toLowerCase(), p]));
  const plan: ImportPlan = { create: [], update: [], unchanged: 0, invalid: [] };

  for (const row of rows) {
    if (row.errors.length) {
      plan.invalid.push(row);
      continue;
    }
    const data = row.data;
    const existing = byBarcode.get(data.barcode.toLowerCase());
    if (!existing) {
      plan.create.push(data);
      continue;
    }

    const changes: Partial<Product> = {};
    if (data.name && data.name !== existing.name) changes.name = data.name;
    if (data.category && data.category !== (existing.category || "")) changes.category = data.category;
    if (data.unit && data.unit !== (existing.unit || "")) changes.unit = data.unit;
    if (data.supplier && data.supplier !== (existing.supplier || "")) changes.supplier = data.supplier;
    if (data.modal != null && data.modal !== Number(existing.modal || 0)) changes.modal = data.modal;
    if (data.price != null && data.price !== Number(existing.price || 0)) changes.price = data.price;
    const stockAfter = data.stock != null && data.stock !== Number(existing.stock || 0) ? data.stock : null;
    if (stockAfter != null) changes.stock = stockAfter;

    if (Object.keys(changes).length) {
      plan.update.push({ product: existing, changes, stockBefore: Number(existing.stock || 0), stockAfter });
    } else {
      plan.unchanged++;
    }
  }
  return plan;
}

/**
 * Apply an import plan. Only adds new products and updates the changed fields of
 * existing ones (merge). Never deletes anything. Stock changes are logged as
 * stock movements so the history stays complete.
 */
export async function applyProductImport(userId: string, plan: ImportPlan, onProgress?: (done: number, total: number) => void) {
  const actor = getCurrentActor();
  const now = new Date();
  type Op = (batch: ReturnType<typeof writeBatch>) => void;
  const ops: Op[] = [];
  const categories = new Set<string>();
  const units = new Set<string>();

  plan.create.forEach((data, index) => {
    const id = `${Date.now()}${String(index).padStart(4, "0")}`;
    const stock = data.stock ?? 0;
    const product = {
      id,
      barcode: data.barcode,
      name: data.name,
      supplier: data.supplier || "",
      price: data.price ?? 0,
      modal: data.modal ?? 0,
      stock,
      initialStock: stock,
      category: data.category || "Umum",
      unit: data.unit || "PCS",
      imageUrl: "",
      invoiceDate: "",
      invoiceNumber: "",
      invoiceNote: "",
      createdAt: now,
      updatedAt: now,
      createdBy: actor,
      updatedBy: actor,
    };
    categories.add(product.category);
    units.add(product.unit);
    ops.push((batch) => batch.set(doc(db, "users", userId, "products", id), withSync(product)));
    ops.push((batch) =>
      batch.set(doc(collection(db, "users", userId, "movements")), {
        productId: id,
        productName: product.name,
        type: "CREATE",
        qty: stock,
        unit: product.unit,
        previousStock: 0,
        currentStock: stock,
        supplier: product.supplier,
        invoice: "",
        reason: "",
        note: "Import Excel",
        changes: null,
        createdBy: actor,
        createdAt: now,
      })
    );
  });

  plan.update.forEach(({ product, changes, stockBefore, stockAfter }) => {
    if (changes.category) categories.add(changes.category);
    if (changes.unit) units.add(changes.unit);
    ops.push((batch) =>
      batch.set(doc(db, "users", userId, "products", product.id), withSync({ ...changes, updatedAt: now, updatedBy: actor }), { merge: true })
    );
    const fieldChanges: Record<string, unknown> = {};
    if (changes.name) Object.assign(fieldChanges, { nameBefore: product.name, nameAfter: changes.name });
    if (changes.supplier) Object.assign(fieldChanges, { supplierBefore: product.supplier, supplierAfter: changes.supplier });
    if (changes.category) Object.assign(fieldChanges, { categoryBefore: product.category, categoryAfter: changes.category });
    if (changes.modal != null) Object.assign(fieldChanges, { modalBefore: product.modal, modalAfter: changes.modal });
    if (changes.price != null) Object.assign(fieldChanges, { priceBefore: product.price, priceAfter: changes.price });
    ops.push((batch) =>
      batch.set(doc(collection(db, "users", userId, "movements")), {
        productId: product.id,
        productName: changes.name ?? product.name,
        type: stockAfter != null ? "ADJUSTMENT" : "EDIT",
        qty: stockAfter != null ? Math.abs(stockAfter - stockBefore) : 0,
        unit: changes.unit ?? product.unit ?? null,
        previousStock: stockBefore,
        currentStock: stockAfter ?? stockBefore,
        supplier: changes.supplier ?? product.supplier ?? "",
        invoice: "",
        reason: stockAfter != null ? "Import Excel" : "",
        note: "Import Excel",
        changes: Object.keys(fieldChanges).length ? fieldChanges : null,
        createdBy: actor,
        createdAt: now,
      })
    );
  });

  categories.forEach((name) =>
    name && ops.push((batch) => batch.set(doc(db, "users", userId, "categories", name), { name }, { merge: true }))
  );
  units.forEach((name) => name && ops.push((batch) => batch.set(doc(db, "users", userId, "units", name), { name }, { merge: true })));

  const CHUNK = 400; // Firestore allows 500 writes per batch
  for (let i = 0; i < ops.length; i += CHUNK) {
    const batch = writeBatch(db);
    ops.slice(i, i + CHUNK).forEach((op) => op(batch));
    await batch.commit();
    onProgress?.(Math.min(i + CHUNK, ops.length), ops.length);
  }
  return { created: plan.create.length, updated: plan.update.length };
}
