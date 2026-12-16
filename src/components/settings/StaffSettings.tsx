import { useEffect, useState } from "react";
import { onAuthStateChanged, updateProfile } from "firebase/auth";
import { Plus, Users } from "lucide-react";

import { auth } from "../../lib/firebase";
import { setOwnerPin } from "../../modules/owner";
import { subscribeStaff, updateStaff, updateStaffPermissions, updateStaffPin, deleteStaff } from "../../modules/staff";
import { getCurrentMode } from "../../modules/staff/session";
import type { Staff } from "../../modules/staff";
import StaffList from "./staff/StaffList";
import OwnerCard from "./owner/OwnerCard";
import StaffModal from "./staff/StaffModal";
import PinModal from "./modals/PinModal";

import AccountSettingsPanel from "./shared/AccountSettingsPanel";
import RenameModal from "./modals/RenameModal";

interface StaffSettingsProps {
  showToast: (message: string) => void;
}

export default function StaffSettings({ showToast }: StaffSettingsProps) {
  const [staffs, setStaffs] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [isRenameOwnerOpen, setIsRenameOwnerOpen] = useState(false);
  const [isOwnerPinOpen, setIsOwnerPinOpen] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const owner = auth.currentUser;
  async function handleUpdatePermissions(staffId: string, permissions: Staff["permissions"]) {
    const user = auth.currentUser;

    if (!user) return;

    await updateStaffPermissions(user.uid, staffId, permissions);

    setStaffs((prev) =>
      prev.map((staff) =>
        staff.id === staffId
          ? {
              ...staff,
              permissions,
            }
          : staff
      )
    );

    showToast("Permission staff berhasil diperbarui.");
  }

  async function handleRenameStaff(staffId: string, newName: string) {
    const user = auth.currentUser;

    if (!user) return;

    const name = newName.trim();

    if (!name) {
      showToast("Nama tidak boleh kosong.");
      return;
    }

    await updateStaff(user.uid, staffId, {
      name,
      updatedAt: new Date(),
    });

    showToast("Nama staff berhasil diperbarui.");
  }

  async function handleChangeStaffPin(staffId: string, pin: string) {
    const user = auth.currentUser;

    if (!user) return;

    await updateStaffPin(user.uid, staffId, pin);

    showToast("PIN staff berhasil diperbarui.");
  }

  async function handleDeleteStaff(staffId: string) {
    const user = auth.currentUser;

    if (!user) return;

    await deleteStaff(user.uid, staffId);

    showToast("Staff berhasil dihapus.");
  }

  async function handleRenameOwner(newName: string) {
    const user = auth.currentUser;

    if (!user) return;

    const name = newName.trim();

    if (!name) {
      showToast("Nama tidak boleh kosong.");
      return;
    }

    await updateProfile(user, {
      displayName: name,
    });

    setOwnerName(name);

    showToast("Nama owner berhasil diperbarui.");
  }

  useEffect(() => {
    let unsubStaff: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setStaffs([]);
        setLoading(false);

        if (unsubStaff) {
          unsubStaff();
          unsubStaff = undefined;
        }

        return;
      }
      setOwnerName(user.displayName ?? "Owner");
      setLoading(true);

      if (unsubStaff) {
        unsubStaff();
      }

      unsubStaff = subscribeStaff(user.uid, (list) => {
        setStaffs(list);
        setLoading(false);
      });
    });

    return () => {
      unsubAuth();

      if (unsubStaff) {
        unsubStaff();
      }
    };
  }, []);

  const mode = getCurrentMode(auth.currentUser?.uid ?? "");

  if (mode !== "OWNER") {
    return <div className="p-6 text-center text-slate-500">Anda tidak memiliki akses ke Staff Management.</div>;
  }

  if (loading) {
    return <div className="p-6 text-sm text-slate-500">Memuat data staff…</div>;
  }

  return (
    <div className="max-w-5xl">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users size={18} />
            </div>
            <div>
              <p className="font-bold text-slate-900">1 Owner, {staffs.length} Staff</p>
              <p className="text-sm text-slate-500">Kelola pegawai, PIN, dan hak akses.</p>
            </div>
          </div>

          <button onClick={() => setIsAddStaffOpen(true)} className="ui-btn-primary gap-2">
            <Plus size={18} />
            Tambah Staff
          </button>
        </div>

        <OwnerCard ownerName={ownerName || owner?.displayName || "Owner"} ownerEmail={owner?.email || "-"} storeName="">
          <AccountSettingsPanel
            accountType="owner"
            accountName={ownerName || owner?.displayName || "Owner"}
            accountEmail={owner?.email || ""}
            storeName="-"
            onRename={() => setIsRenameOwnerOpen(true)}
            onChangePin={() => setIsOwnerPinOpen(true)}
          />
        </OwnerCard>

        {/* Staff List */}
        <StaffList
          staffs={staffs}
          onAddStaff={() => setIsAddStaffOpen(true)}
          onUpdatePermissions={handleUpdatePermissions}
          onRenameStaff={handleRenameStaff}
          onChangeStaffPin={handleChangeStaffPin}
          onDeleteStaff={handleDeleteStaff}
          showToast={showToast}
        />

        <StaffModal
          open={isAddStaffOpen}
          ownerUid={auth.currentUser?.uid ?? ""}
          onClose={() => setIsAddStaffOpen(false)}
          showToast={showToast}
          onSaved={async () => {
            setIsAddStaffOpen(false);
          }}
        />
        <RenameModal
          open={isRenameOwnerOpen}
          currentName={ownerName || owner?.displayName || ""}
          onClose={() => setIsRenameOwnerOpen(false)}
          onSave={async (newName) => {
            await handleRenameOwner(newName);

            setIsRenameOwnerOpen(false);
          }}
        />
        <PinModal
          open={isOwnerPinOpen}
          showToast={showToast}
          onClose={() => setIsOwnerPinOpen(false)}
          onSave={async (pin) => {
            const user = auth.currentUser;

            if (!user) return;

            await setOwnerPin(user.uid, pin);

            showToast("PIN owner berhasil diperbarui.");

            setIsOwnerPinOpen(false);
          }}
        />
      </section>
    </div>
  );
}
