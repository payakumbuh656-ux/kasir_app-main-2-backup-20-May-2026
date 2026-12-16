import type { Dispatch, SetStateAction } from "react";

import type { SettingsTab } from "../../types/settings";

import SettingsMenu from "./SettingsMenu";
import StoreSettings from "./StoreSettings";
import PrinterSettings from "./PrinterSettings";
import StaffSettings from "./StaffSettings";
import SoftwareUpdate from "./SoftwareUpdate";
import SecuritySettings from "./SecuritySettings";
import ReceiptSettings from "./ReceiptSettings";

interface SettingsPageProps {
  settingsTab: SettingsTab;
  setSettingsTab: Dispatch<SetStateAction<SettingsTab>>;

  setupStoreName: string;
  setSetupStoreName: Dispatch<SetStateAction<string>>;

  user: any;
  role: string;

  darkMode: boolean;
  setDarkMode: Dispatch<SetStateAction<boolean>>;

  storeName: string;
  storeLogo: string;
  setStoreLogo: Dispatch<SetStateAction<string>>;

  handleSaveStore: () => void | Promise<void>;

  showToast: (message: string) => void;
}

export default function SettingsPage({
  settingsTab,
  setSettingsTab,

  setupStoreName,
  setSetupStoreName,

  user,
  role,

  darkMode,
  setDarkMode,

  storeName,
  storeLogo,
  setStoreLogo,

  handleSaveStore,

  showToast,
}: SettingsPageProps) {
  return (
    <>

      <SettingsMenu settingsTab={settingsTab} setSettingsTab={setSettingsTab} />

      {settingsTab === "store" && (
        <StoreSettings
          setupStoreName={setupStoreName}
          setSetupStoreName={setSetupStoreName}
          user={user}
          role={role}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          storeLogo={storeLogo}
          setStoreLogo={setStoreLogo}
          handleSaveStore={handleSaveStore}
        />
      )}

      {settingsTab === "printer" && <PrinterSettings darkMode={darkMode} />}

      {settingsTab === "receipt" && (
        <ReceiptSettings userId={user?.uid} storeName={storeName} storeLogo={storeLogo} showToast={showToast} />
      )}

      {settingsTab === "staff" && <StaffSettings showToast={showToast} />}

      {settingsTab === "security" && <SecuritySettings showToast={showToast} onManageStaff={() => setSettingsTab("staff")} />}

      {settingsTab === "update" && <SoftwareUpdate />}
    </>
  );
}
