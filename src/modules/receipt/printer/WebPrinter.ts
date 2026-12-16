import { getReceiptConfig } from "../receiptConfig";

export class WebPrinter {
  /** Print dialog sized to the receipt paper chosen in Pengaturan > Struk. */
  static print(): void {
    const paper = getReceiptConfig().paper;
    const style = document.createElement("style");
    style.textContent = `@media print{@page{size:${paper}mm auto;margin:0}.receipt-print{width:${paper - 2}mm!important;max-width:${paper - 2}mm!important}}`;
    document.head.appendChild(style);
    const cleanup = () => {
      style.remove();
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 60_000);
  }
}
