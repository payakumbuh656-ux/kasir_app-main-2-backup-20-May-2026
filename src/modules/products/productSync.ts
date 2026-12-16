/**
 * Product sync that keeps Firestore reads low.
 *
 * - Once a day (or the first time on a device) the whole product list is read from
 *   the server, exactly like before.
 * - Otherwise the list comes from the device's Firestore cache (free), and the server
 *   is asked only for products changed since the last sync (`syncedAt`), plus
 *   tombstones of deleted products.
 * - Every product write stamps `syncedAt` with the server's clock (see `withSync`).
 *
 * Nothing here deletes or rewrites stored products; it only decides what to read.
 */
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type QuerySnapshot,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import type { Product } from "../../types/product";

const FULL_SYNC_EVERY_MS = 24 * 60 * 60 * 1000;
// Until every open tab has reloaded into this version (older tabs write without
// syncedAt), keep the old full-read behaviour.
const INCREMENTAL_FROM = Date.parse("2026-12-20T00:00:00+07:00");
const OVERLAP_MS = 2 * 60 * 1000; // re-read a small overlap; duplicates are harmless
const storageKey = (uid: string) => `indotech_product_sync_v1_${uid}`;

interface SyncState {
  lastSync: number; // server time (ms) of the newest change seen
  fullAt: number; // device time of the last full read
  count: number; // products after the last full read (cache sanity check)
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
    /* storage full or blocked: next open simply does a full read */
  }
}

/** Add the server-time stamp used by the incremental sync to any product write. */
export function withSync<T extends object>(data: T): T & { syncedAt: ReturnType<typeof serverTimestamp> } {
  return { ...data, syncedAt: serverTimestamp() };
}

/** Delete a product and leave a tombstone so other devices drop it too. */
export async function deleteProductWithTombstone(uid: string, productId: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, "users", uid, "products", productId));
  batch.set(doc(db, "users", uid, "deletedProducts", productId), { deletedAt: serverTimestamp(), syncedAt: serverTimestamp() });
  await batch.commit();
}

function newestSync(snapshot: QuerySnapshot<DocumentData>, current: number) {
  let newest = current;
  snapshot.docs.forEach((item) => {
    if (item.metadata.hasPendingWrites) return; // local estimate, not server time
    const value = item.get("syncedAt");
    if (value instanceof Timestamp) newest = Math.max(newest, value.toMillis());
  });
  return newest;
}

const toProducts = (snapshot: QuerySnapshot<DocumentData>) =>
  snapshot.docs.map((item) => ({ ...item.data({ serverTimestamps: "estimate" }), id: item.id }) as Product);

export function subscribeProducts(
  uid: string,
  onProducts: (products: Product[]) => void,
  onError: (error: unknown) => void
): () => void {
  const productsRef = collection(db, "users", uid, "products");
  const deletedRef = collection(db, "users", uid, "deletedProducts");
  const state = readState(uid);
  const stops: (() => void)[] = [];
  let stopped = false;

  const startFull = () => {
    // Same as before: realtime listener on the whole collection.
    let lastSync = state?.lastSync ?? 0;
    let emitted = false;
    stops.push(
      onSnapshot(
        productsRef,
        // Metadata changes are needed to learn when the server confirmed the data,
        // even if nothing differs from the cache.
        { includeMetadataChanges: true },
        (snapshot) => {
          if (!emitted || snapshot.docChanges().length) {
            emitted = true;
            onProducts(toProducts(snapshot));
          }
          if (!snapshot.metadata.fromCache) {
            lastSync = newestSync(snapshot, lastSync);
            writeState(uid, { lastSync, fullAt: Date.now(), count: snapshot.size });
          }
        },
        onError
      )
    );
  };

  const fullDue = Date.now() < INCREMENTAL_FROM || !state || Date.now() - state.fullAt > FULL_SYNC_EVERY_MS || Date.now() < state.fullAt;
  if (fullDue) {
    startFull();
    return () => stops.forEach((stop) => stop());
  }

  // Incremental mode.
  let lastSync = state.lastSync;
  let deletedIds = new Set<string>();
  let cached: Product[] = [];
  let checkedCache = false;

  const emit = () => onProducts(deletedIds.size ? cached.filter((p) => !deletedIds.has(p.id)) : cached);

  // 1) Product list straight from the device cache (no billed reads). It also reflects
  //    this device's own writes instantly and whatever the change listener pulls in.
  stops.push(
    onSnapshot(
      productsRef,
      { source: "cache" },
      (snapshot) => {
        cached = toProducts(snapshot);
        if (!checkedCache) {
          checkedCache = true;
          // Cache is missing products (cleared or evicted): fall back to a full read.
          if (snapshot.size < state.count) {
            stops.splice(0).forEach((stop) => stop());
            if (!stopped) startFull();
            return;
          }
        }
        // Keep the expected count current (it also drops when a product is deleted).
        const current = readState(uid);
        if (current && !snapshot.metadata.hasPendingWrites) writeState(uid, { ...current, count: snapshot.size });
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

  // 2) From the server, only what changed since the last sync.
  const since = Timestamp.fromMillis(Math.max(0, lastSync - OVERLAP_MS));
  const remember = (snapshot: QuerySnapshot<DocumentData>) => {
    if (snapshot.metadata.fromCache) return;
    lastSync = newestSync(snapshot, lastSync);
    const current = readState(uid);
    writeState(uid, { lastSync, fullAt: current?.fullAt ?? state.fullAt, count: current?.count ?? state.count });
  };
  stops.push(onSnapshot(query(productsRef, where("syncedAt", ">=", since)), { includeMetadataChanges: true }, remember, onError));
  stops.push(onSnapshot(query(deletedRef, where("syncedAt", ">=", since)), { includeMetadataChanges: true }, remember, onError));

  return () => {
    stopped = true;
    stops.forEach((stop) => stop());
  };
}
