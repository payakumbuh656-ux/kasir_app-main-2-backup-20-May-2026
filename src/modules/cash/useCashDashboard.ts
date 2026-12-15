import { useEffect, useMemo, useState } from "react";
import { collection, doc, getDoc, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { cashBounds, cashDayKey } from "./calculations";
import type { CashDay, CashEntry, CashRefund, CashTransaction, DashboardPeriod } from "./types";

type Slot = "day" | "entries" | "transactions" | "refunds";
type State = {
  scope: string;
  day: CashDay | null;
  entries: CashEntry[];
  transactions: CashTransaction[];
  refundSources?: CashTransaction[];
  refunds: CashRefund[];
  ready: Partial<Record<Slot, boolean>>;
  cached: Partial<Record<Slot, boolean>>;
  errors: Partial<Record<Slot, string>>;
};
const empty = (scope: string): State => ({
  scope,
  day: null,
  entries: [],
  transactions: [],
  refunds: [],
  ready: {},
  cached: {},
  errors: {},
});
/**
 * `sharedTransactions`: sales the app already listens to (covering at least this period).
 * When given, the dashboard filters them in memory instead of opening a second
 * Firestore query, so opening Laporan costs no extra transaction reads.
 */
export function useCashDashboard(userId: string, period: DashboardPeriod, sharedTransactions?: CashTransaction[]) {
  const useShared = Array.isArray(sharedTransactions);
  const [dayKey, setDayKey] = useState(() => cashDayKey());
  const scope = `${userId}:${dayKey}:${period}`;
  const [state, setState] = useState<State>(() => empty(scope));
  useEffect(() => {
    const refresh = () => setDayKey(cashDayKey());
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  useEffect(() => {
    let active = true;
    setState(empty(scope));
    const update = (slot: Slot, data: Partial<State>, fromCache: boolean) => {
      if (!active) return;
      setState((previous) => {
        const current = previous.scope === scope ? previous : empty(scope);
        return {
          ...current,
          ...data,
          ready: { ...current.ready, [slot]: true },
          cached: { ...current.cached, [slot]: fromCache },
          errors: { ...current.errors, [slot]: "" },
        };
      });
    };
    const fail = (slot: Slot) => (error: unknown) => {
      console.error("CASH DASHBOARD", slot, error);
      if (active)
        setState((previous) => ({
          ...previous,
          ready: { ...previous.ready, [slot]: true },
          errors: {
            ...previous.errors,
            [slot]: "Data kas belum dapat dimuat. Periksa koneksi dan izin akses, lalu muat ulang halaman.",
          },
        }));
    };
    const { start, end } = cashBounds(dayKey, period);
    const dayRef = doc(db, "users", userId, "cashDays", dayKey);
    const unsubscribe = [
      onSnapshot(
        dayRef,
        { includeMetadataChanges: true },
        (snapshot) =>
          update("day", { day: snapshot.exists() ? (snapshot.data() as CashDay) : null }, snapshot.metadata.fromCache),
        fail("day")
      ),
      onSnapshot(
        collection(dayRef, "entries"),
        { includeMetadataChanges: true },
        (snapshot) => {
          const entries = snapshot.docs
            .map((entry) => ({ ...entry.data(), id: entry.id }) as CashEntry)
            .sort((a, b) => b.date - a.date);
          update("entries", { entries }, snapshot.metadata.fromCache);
        },
        fail("entries")
      ),
      onSnapshot(
        query(collection(db, "users", userId, "returns"), where("date", ">=", start), where("date", "<", end)),
        { includeMetadataChanges: true },
        (snapshot) => {
          const refunds = snapshot.docs.map((refund) => ({ ...refund.data(), id: refund.id }) as CashRefund);
          update("refunds", { refunds }, snapshot.metadata.fromCache);
          // Refunds without a payment method borrow it from their original sale, which may be older
          // than this period: fetch just those sales so the payment breakdown stays the same as before.
          const ids = [
            ...new Set(
              refunds
                .filter((refund) => refund.transactionId && (refund.paymentMethod == null || String(refund.paymentMethod).trim() === ""))
                .map((refund) => String(refund.transactionId))
            ),
          ];
          Promise.all(ids.map((id) => getDoc(doc(db, "users", userId, "transactions", id))))
            .then((docs) => {
              if (!active) return;
              const refundSources = docs
                .filter((source) => source.exists())
                .map((source) => ({ ...source.data(), id: source.id }) as CashTransaction);
              setState((previous) => (previous.scope === scope ? { ...previous, refundSources } : previous));
            })
            .catch((error) => console.error("CASH DASHBOARD refund sources", error));
        },
        fail("refunds")
      ),
    ];
    if (useShared) {
      update("transactions", {}, false);
    } else {
      unsubscribe.push(
        // Only the selected period is read (hemat Firestore read).
        onSnapshot(
          query(
            collection(db, "users", userId, "transactions"),
            where("date", ">=", start),
            where("date", "<", end),
            orderBy("date", "desc")
          ),
          { includeMetadataChanges: true },
          (snapshot) => {
            update(
              "transactions",
              {
                transactions: snapshot.docs.map(
                  (transaction) => ({ ...transaction.data(), id: transaction.id }) as CashTransaction
                ),
              },
              snapshot.metadata.fromCache
            );
          },
          fail("transactions")
        )
      );
    }
    return () => {
      active = false;
      unsubscribe.forEach((stop) => stop());
    };
  }, [userId, dayKey, period, scope, useShared]);
  const current = state.scope === scope ? state : empty(scope);
  const periodTransactions = useMemo(() => {
    if (!useShared) return current.transactions;
    const { start, end } = cashBounds(dayKey, period);
    return (sharedTransactions ?? []).filter((transaction) => Number(transaction.date) >= start && Number(transaction.date) < end);
  }, [useShared, sharedTransactions, current.transactions, dayKey, period]);
  // Out-of-period sales are skipped by the period filters, so adding them only serves refund lookups.
  const loadedIds = new Set(periodTransactions.map((transaction) => transaction.id));
  const transactions = [
    ...periodTransactions,
    ...(current.refundSources ?? []).filter((source) => !loadedIds.has(source.id)),
  ];
  return {
    ...current,
    transactions,
    dayKey,
    loading: ["day", "entries", "transactions", "refunds"].some((slot) => !current.ready[slot as Slot]),
    error: Object.values(current.errors).find(Boolean) ?? "",
    syncing: Object.values(current.cached).some(Boolean),
  };
}
