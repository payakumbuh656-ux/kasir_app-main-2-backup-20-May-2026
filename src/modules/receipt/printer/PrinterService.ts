import type { ReceiptData } from "../receiptTypes";
import { buildReceiptLines, encodeEscPos } from "../escpos";
import { WebPrinter } from "./WebPrinter";
import { getPrinterConfig, isElectron, type PrinterConfig } from "./printerConfig";
import { printAndroid, printBle, printElectron, printRawBt } from "./drivers";

export class PrinterService {
  /**
   * Prints a receipt with the mode chosen for this device.
   * Without receipt data, or in "browser" mode, it uses the print dialog exactly as before,
   * so the web app keeps working with no setup at all.
   */
  static async print(receipt?: ReceiptData | null, config: PrinterConfig = getPrinterConfig()): Promise<void> {
    if (!receipt || config.mode === "browser") {
      WebPrinter.print();
      return;
    }
    const lines = buildReceiptLines(receipt);
    const bytes = encodeEscPos(lines, config.feedLines);
    switch (config.mode) {
      case "rawbt":
        return printRawBt(bytes);
      case "bluetooth":
        return printBle(bytes);
      case "android":
        return printAndroid(config.device, bytes);
      case "electron":
        return printElectron(config.device, lines);
    }
  }

  static async getPrinters() {
    if (!isElectron()) return [];
    return window.electron.printer.getPrinters();
  }
}
