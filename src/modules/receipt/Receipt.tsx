import { buildReceiptLines } from "./escpos";
import { useReceiptConfig, type ReceiptConfig } from "./receiptConfig";
import type { ReceiptData } from "./receiptTypes";

interface ReceiptProps {
  receipt: ReceiptData | null;
  logoUrl?: string;
  /** Override the saved settings (live preview in Pengaturan > Struk). */
  config?: ReceiptConfig;
}

/**
 * On-screen / print-dialog receipt. Built from the same lines as the thermal
 * printer, so what the cashier sees is exactly what gets printed.
 */
export default function Receipt({ receipt, logoUrl, config }: ReceiptProps) {
  const saved = useReceiptConfig();
  const settings = config ?? saved;
  if (!receipt) return null;
  const lines = buildReceiptLines(receipt, settings);
  const chars = settings.paper === 80 ? 48 : 32;

  return (
    <div
      className="receipt-print theme-paper mx-auto bg-white font-mono text-[11px] leading-[1.35] text-black"
      style={{ width: `${chars}ch`, maxWidth: "100%" }}
    >
      {settings.showLogo && logoUrl && (
        <img src={logoUrl} alt="" className="mx-auto mb-1 h-14 w-14 object-contain grayscale" />
      )}
      {lines.map((line, index) => (
        <div
          key={index}
          className="whitespace-pre"
          style={{
            textAlign: line.align ?? "left",
            fontWeight: line.bold ? 700 : 400,
            fontSize: line.double ? "15px" : undefined,
            lineHeight: line.double ? 1.25 : undefined,
          }}
        >
          {line.text || "\u00a0"}
        </div>
      ))}
    </div>
  );
}
