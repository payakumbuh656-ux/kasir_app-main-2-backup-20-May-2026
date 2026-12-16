/**
 * Sales history sync that reads mostly from the device's own database.
 *
 * Firestore keeps a copy of every sale it has seen in the browser (IndexedDB).
 * Reading that copy is free. So, per device:
 * - Once a day, the first time, or when an older date range is opened, the sales
 *   window is read from the server exactly like before ("full").
 * - Otherwise the list comes from the device copy, and the server is asked only for
 *   - new sales (by `date`, which every app version writes),
 *   - sales changed since the last sync (returns, by `syncedAt`),
 *   - deleted sales (tombstones in `deletedTransactions`).
 *
 * Nothing here writes or deletes sales; it only decides what to read.
 */
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  orderBy,
  query,
  Timestamp,
  where,
  type DocumentData,
  type QuerySnapshot,
} from "firebase/firestore";
import { db } from "../../lib/firebase";

const FULL_SYNC_EVERY_MS = 24 * 60 * 60 * 1000;
const DATE_OVERLAP_MS = 15 * 60 * 1000; // covers small clock differences between devices
const SYNC_OVERLAP_MS = 2 * 60 * 1000;
// Until every open tab has reloaded into this version, keep the old behaviour.
const INCREMENTAL_FROM = Date.parse("2026-12-20T00:00:00+07:00");
const storageKey = (uid: string) => `indotech_tx_sync_v1_${uid}`;

interface SyncState {
  fullAt: number; // device time of the last full read
  coveredFrom: number; // oldest sale date the device copy is complete from
  lastDate: number; // newest sale date seen from the server
  lastSync: number; // newest syncedAt (server time) seen
}

function readState(uid: string): SyncState | null {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    return raw ? (JSON.parse(raw) as SyncState) : null;
  } catch {
    return null;
  }
}

function writeState(uid: string, state: SyncState) {
  try {
    localStorage.setItem(storageKey(uid), JSON.stringify(state));
  } catch {
    /* storage blocked: the next open simply does a full read */
  }
}

function newest(snapshot: QuerySnapshot<DocumentData>, state: Pick<SyncState, "lastDate" | "lastSync">) {
  let { lastDate, lastSync } = state;
  snapshot.docs.forEach((item) => {
    if (item.metadata.hasPendingWrites) return;
    const date = Number(item.get("date"));
    if (Number.isFinite(date)) lastDate = Math.max(lastDate, date);
    const synced = item.get("syncedAt");
    if (synced instanceof Timestamp) lastSync = Math.max(lastSync, synced.toMillis());
  });
  return { lastDate, lastSync };
}

const toList = (snapshot: QuerySnapshot<DocumentData>) =>
  snapshot.docs.map((item) => ({ id: item.id, ...item.data({ serverTimestamps: "estimate" }) }));

export function subscribeTransactions(
  uid: string,
  from: number,
  onTransactions: (transactions: any[]) => void,
  onError: (error: unknown) => void
): () => void {
  const ref = collection(db, "users", uid, "transactions");
  const deletedRef = collection(db, "users", uid, "deletedTransactions");
  const windowQuery = query(ref, where("date", ">=", from), orderBy("date", "desc"));
  const state = readState(uid);
  const stops: (() => void)[] = [];
  let stopped = false;

  const startFull = () => {
    let marks = { lastDate: state?.lastDate ?? 0, lastSync: state?.lastSync ?? 0 };
    let emitted = false;
    stops.push(
      onSnapshot(
        windowQuery,
        { includeMetadataChanges: true },
        (snapshot) => {
          if (!emitted || snapshot.docChanges().length) {
            emitted = true;
            onTransactions(toList(snapshot));
          }
          if (snapshot.metadata.fromCache) return;
          marks = newest(snapshot, marks);
          const previous = readState(uid);
          writeState(uid, {
            ...marks,
            fullAt: Date.now(),
            // Widen coverage only when the previous copy was still fresh enough to join.
            coveredFrom: previous && previous.coveredFrom < from && Date.now() - previous.fullAt < FULL_SYNC_EVERY_MS ? previous.coveredFrom : from,
          });
        },
        onError
      )
    );
  };

  const now = Date.now();
  const fullDue =
    now < INCREMENTAL_FROM || !state || now - state.fullAt > FULL_SYNC_EVERY_MS || now < state.fullAt || from < state.coveredFrom;

  if (fullDue) {
    startFull();
    return () => stops.forEach((stop) => stop());
  }

  // Incremental mode.
  let marks = { lastDate: state.lastDate, lastSync: state.lastSync };
  let deletedIds = new Set<string>();
  let cached: any[] = [];
  let checked = false;
  const emit = () => onTransactions(deletedIds.size ? cached.filter((t) => !deletedIds.has(t.id)) : cached);

  // 1) Sales list from the device copy: free, and updated by the listeners below.
  stops.push(
    onSnapshot(
      windowQuery,
      { source: "cache" },
      (snapshot) => {
        if (!checked) {
          checked = true;
          // Device copy is gone (cleared by the browser): read from the server instead.
          if (snapshot.empty && state.lastDate >= from) {
            stops.splice(0).forEach((stop) => stop());
            if (!stopped) startFull();
            return;
          }
        }
        cached = toList(snapshot);
        emit();
      },
      onError
    )
  );
  stops.push(
    onSnapshot(
      deletedRef,
      { source: "cache" },
      (snapshot) => {
        deletedIds = new Set(snapshot.docs.map((item) => item.id));
        emit();
      },
      onError
    )
  );

  // 2) From the server: only new, changed or deleted sales.
  const remember = (snapshot: QuerySnapshot<DocumentData>) => {
    if (snapshot.metadata.fromCache) return;
    marks = newest(snapshot, marks);
    const current = readState(uid) ?? state;
    writeState(uid, { ...current, lastDate: Math.max(current.lastDate, marks.lastDate), lastSync: Math.max(current.lastSync, marks.lastSync) });
  };
  const since = Timestamp.fromMillis(Math.max(0, marks.lastSync - SYNC_OVERLAP_MS));
  stops.push(
    onSnapshot(query(ref, where("date", ">=", Math.max(from, marks.lastDate - DATE_OVERLAP_MS))), { includeMetadataChanges: true }, remember, onError)
  );
  stops.push(onSnapshot(query(ref, where("syncedAt", ">=", since)), { includeMetadataChanges: true }, remember, onError));
  stops.push(onSnapshot(query(deletedRef, where("syncedAt", ">=", since)), { includeMetadataChanges: true }, remember, onError));

  return () => {
    stopped = true;
    stops.forEach((stop) => stop());
  };
}

/** Delete sales and leave tombstones so every device removes them too. */
export async function deleteTransactionsWithTombstone(uid: string, ids: string[]) {
  for (let i = 0; i < ids.length; i += 200) {
    const batch = writeBatch(db);
    ids.slice(i, i + 200).forEach((id) => {
      batch.delete(doc(db, "users", uid, "transactions", id));
      batch.set(doc(db, "users", uid, "deletedTransactions", id), { deletedAt: serverTimestamp(), syncedAt: serverTimestamp() });
    });
    await batch.commit();
  }
}
