/**
 * Monthly sales summaries for the "Tahun Ini" report.
 *
 * A summary is only a cache of a closed month's sales (users/{uid}/monthlySummaries/YYYY-MM):
 * it can always be rebuilt from the transactions, and it is never the only copy of
 * anything. The report reads at most 11 small summary docs instead of every sale of
 * the year. The current month always comes from the live transactions.
 *
 * Per product it keeps quantity (q) and revenue (r = price × qty), so profit is still
 * computed with today's cost price exactly like before: r − modal × q.
 */
import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, getDocs, query, setDoc, where, writeBatch } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { toNetSale } from "./netSales";

export interface MonthSummary {
  month: string; // YYYY-MM
  count: number;
  total: number;
  items: Record<string, { q: number; r: number; n?: string }>;
  version: 2; // 2 = amounts and quantities after returns
}

export const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

function summarize(month: string, transactions: any[]): MonthSummary {
  const summary: MonthSummary = { month, count: 0, total: 0, items: {}, version: 2 };
  for (const raw of transactions) {
    const t = toNetSale(raw);
    summary.count += 1;
    summary.total += Number(t.total) || 0;
    for (const item of (t.items as any[]) || []) {
      const id = String(item.id ?? item.name ?? "-");
      const entry = (summary.items[id] ??= { q: 0, r: 0, n: item.name });
      const qty = Number(item.quantity) || 0;
      entry.q += qty;
      entry.r += (Number(item.price) || 0) * qty;
    }
  }
  return summary;
}

/** Forget the summary of the month a sale belongs to (it is rebuilt on next view). */
export async function invalidateMonthSummary(uid: string, saleDate: number) {
  const date = new Date(Number(saleDate));
  if (!Number.isFinite(date.getTime())) return;
  const now = new Date();
  if (monthKey(date) === monthKey(now)) return; // current month is never summarized
  await deleteDoc(doc(db, "users", uid, "monthlySummaries", monthKey(date))).catch(() => {});
}

export async function clearMonthSummaries(uid: string) {
  const snapshot = await getDocs(collection(db, "users", uid, "monthlySummaries"));
  for (let i = 0; i < snapshot.docs.length; i += 400) {
    const batch = writeBatch(db);
    snapshot.docs.slice(i, i + 400).forEach((item) => batch.delete(item.ref));
    await batch.commit();
  }
}

export interface YearSummary {
  ready: boolean;
  count: number;
  total: number;
  items: Map<string, { q: number; r: number }>;
}

const EMPTY: YearSummary = { ready: false, count: 0, total: 0, items: new Map() };

/**
 * Closed months of the current year, from summaries (building any that are missing).
 * `legacy` are sales with old non-numeric dates (already converted), added on top.
 */
export function useYearSummary(uid: string | undefined, enabled: boolean, today: Date, legacy: any[]): YearSummary {
  const [result, setResult] = useState<YearSummary>(EMPTY);
  const year = today.getFullYear();
  const currentMonth = today.getMonth();

  useEffect(() => {
    if (!uid || !enabled) return;
    let active = true;
    setResult((prev) => ({ ...prev, ready: false }));

    (async () => {
      const months = Array.from({ length: currentMonth }, (_, m) => monthKey(new Date(year, m, 1)));
      const ref = collection(db, "users", uid, "monthlySummaries");
      const found = new Map<string, MonthSummary>();
      if (months.length) {
        const snapshot = await getDocs(query(ref, where("month", ">=", months[0]), where("month", "<=", months[months.length - 1])));
        snapshot.docs.forEach((item) => {
          const data = item.data() as MonthSummary;
          if (data?.version === 2) found.set(data.month, data);
        });
      }

      // Build missing months once from their sales (same cost as the old report, one time only).
      for (const month of months) {
        if (found.has(month)) continue;
        const [y, m] = month.split("-").map(Number);
        const start = new Date(y, m - 1, 1).getTime();
        const end = new Date(y, m, 1).getTime();
        const sales = await getDocs(
          query(collection(db, "users", uid, "transactions"), where("date", ">=", start), where("date", "<", end))
        );
        const summary = summarize(month, sales.docs.map((item) => item.data()));
        found.set(month, summary);
        setDoc(doc(ref, month), summary).catch((error) => console.error("MONTH SUMMARY", error));
      }

      const total = { count: 0, total: 0, items: new Map<string, { q: number; r: number }>() };
      const add = (s: MonthSummary) => {
        total.count += s.count;
        total.total += s.total;
        for (const [id, v] of Object.entries(s.items)) {
          const entry = total.items.get(id) ?? { q: 0, r: 0 };
          entry.q += v.q;
          entry.r += v.r;
          total.items.set(id, entry);
        }
      };
      found.forEach(add);

      // Sales with old-format dates are not in the numeric-date queries above.
      const yearStart = new Date(year, 0, 1).getTime();
      const monthStart = new Date(year, currentMonth, 1).getTime();
      const legacyClosed = legacy.filter((t) => t.date >= yearStart && t.date < monthStart);
      if (legacyClosed.length) add(summarize("legacy", legacyClosed));

      if (active) setResult({ ready: true, ...total });
    })().catch((error) => {
      // Keep showing "Memuat…" rather than a wrong (too small) number; retried on next open.
      console.error("YEAR SUMMARY", error);
    });

    return () => {
      active = false;
    };
  }, [uid, enabled, year, currentMonth, legacy]);

  return result;
}
