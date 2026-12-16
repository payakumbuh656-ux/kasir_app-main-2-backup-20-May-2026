import { useSyncExternalStore } from "react";

/**
 * Receipt layout chosen by the store owner. Saved on the store profile
 * (users/{uid}.receiptConfig) so every device prints the same receipt, and cached
 * in localStorage so printing never waits for the network.
 */
export type ReceiptLayout = "classic" | "compact" | "detailed";

export interface ReceiptConfig {
  layout: ReceiptLayout;
  paper: 58 | 80;
  /** Name at the top of the receipt; empty = store name. */
  headerName: string;
  address: string;
  phone: string;
  /** Extra header line, e.g. Instagram or branch name. */
  headerNote: string;
  showLogo: boolean;
  showInvoice: boolean;
  showDate: boolean;
  showCashier: boolean;
  showItemCount: boolean;
  showSubtotal: boolean;
  showPayment: boolean;
  footer: string[];
  autoPrint: boolean;
}

export const DEFAULT_RECEIPT_CONFIG: ReceiptConfig = {
  layout: "classic",
  paper: 58,
  headerName: "",
  address: "",
  phone: "",
  headerNote: "",
  showLogo: false,
  showInvoice: true,
  showDate: true,
  showCashier: true,
  showItemCount: false,
  showSubtotal: false,
  showPayment: true,
  footer: ["Terima kasih telah berbelanja", "", ""],
  autoPrint: false,
};

const KEY = "indotech_receipt_config";

export function normalizeReceiptConfig(value: unknown): ReceiptConfig {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<ReceiptConfig>;
  const merged = { ...DEFAULT_RECEIPT_CONFIG, ...raw };
  const footer = Array.isArray(raw.footer) ? raw.footer.map((line) => String(line ?? "")) : DEFAULT_RECEIPT_CONFIG.footer;
  return {
    ...merged,
    layout: (["classic", "compact", "detailed"] as const).includes(merged.layout) ? merged.layout : "classic",
    paper: merged.paper === 80 ? 80 : 58,
    footer: [footer[0] ?? "", footer[1] ?? "", footer[2] ?? ""],
  };
}

let current: ReceiptConfig = (() => {
  try {
    return normalizeReceiptConfig(JSON.parse(localStorage.getItem(KEY) || "null"));
  } catch {
    return DEFAULT_RECEIPT_CONFIG;
  }
})();
const listeners = new Set<() => void>();

export const getReceiptConfig = () => current;

export function setReceiptConfig(value: unknown) {
  current = normalizeReceiptConfig(value);
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage blocked: keep it in memory */
  }
  listeners.forEach((listener) => listener());
}

export function useReceiptConfig(): ReceiptConfig {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getReceiptConfig,
    getReceiptConfig
  );
}

export const receiptColumns = (paper: 58 | 80) => (paper === 80 ? 48 : 32);
