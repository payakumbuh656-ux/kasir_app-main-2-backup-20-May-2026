/**
 * Sales after returns, for reports. Nothing is written: the stored sale stays as it is.
 *
 * - Amount: `netTotal` (written on every return), else total − returnedAmount, else total.
 * - Items: returns recorded per item (`returnedItems`, from now on) are subtracted exactly.
 *   Older returns only stored the amount, so their items are scaled by net / total.
 */
export function netAmount(t: any): number {
  const total = Number(t?.total) || 0;
  if (t?.netTotal !== undefined && t?.netTotal !== null && Number.isFinite(Number(t.netTotal))) return Number(t.netTotal);
  return total - (Number(t?.returnedAmount) || 0);
}

export function netItems(t: any): any[] {
  const items: any[] = Array.isArray(t?.items) ? t.items : [];
  const returned = Number(t?.returnedAmount) || 0;
  if (!returned) return items;
  const perItem = t?.returnedItems as Record<string, number> | undefined;
  if (perItem && typeof perItem === "object") {
    return items.map((item) => ({
      ...item,
      quantity: Math.max(0, (Number(item.quantity) || 0) - (Number(perItem[String(item.id)]) || 0)),
    }));
  }
  const total = Number(t?.total) || 0;
  const ratio = total > 0 ? Math.max(0, netAmount(t)) / total : 0;
  return items.map((item) => ({ ...item, quantity: (Number(item.quantity) || 0) * ratio }));
}

/** Same sale with amount and items after returns (for report math only). */
export function toNetSale<T extends object>(t: T): T {
  const anyT = t as any;
  if (!(Number(anyT?.returnedAmount) > 0)) return t;
  return { ...anyT, total: netAmount(anyT), items: netItems(anyT) };
}
