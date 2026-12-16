import type { LucideIcon } from "lucide-react";
import { Printer, ReceiptText, ShieldCheck, Store, Users, Download } from "lucide-react";

import type { SettingsTab } from "../../types/settings";

export interface SettingsMenuItem {
  id: SettingsTab;
  title: string;
  subtitle: string;
  icon: LucideIcon;
}

export const SETTINGS_MENUS: SettingsMenuItem[] = [
  {
    id: "store",
    title: "Toko",
    subtitle: "Profil & Identitas",
    icon: Store,
  },
  {
    id: "printer",
    title: "Printer",
    subtitle: "Thermal Printer",
    icon: Printer,
  },
  {
    id: "receipt",
    title: "Struk",
    subtitle: "Tata letak & isi",
    icon: ReceiptText,
  },
  {
    id: "staff",
    title: "Owner dan Staff",
    subtitle: "Kelola Peran",
    icon: Users,
  },
  {
    id: "security",
    title: "Keamanan",
    subtitle: "PIN & Hak Akses",
    icon: ShieldCheck,
  },
  {
    id: "update",
    title: "Software Update",
    subtitle: "Versi & Pembaruan",
    icon: Download,
  },
];
