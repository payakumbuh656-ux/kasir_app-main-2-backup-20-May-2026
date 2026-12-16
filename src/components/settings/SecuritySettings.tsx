import { useEffect, useState } from "react";
import { KeyRound, Lock, ShieldCheck, UserCog } from "lucide-react";

import { auth } from "../../lib/firebase";
import { setOwnerPin } from "../../modules/owner";
import { subscribeStaff, type Staff } from "../../modules/staff";
import PinModal from "./modals/PinModal";

const PERMISSION_LABELS: Record<keyof Staff["permissions"], string> = {
  checkout: "Transaksi kasir",
  inventory: "Stok barang",
  adjustment: "Stock opname",
  dashboard: "Laporan",
  itemDiscount: "Diskon per barang",
  invoiceDiscount: "Diskon nota",
  return: "Retur",
  void: "Batalkan transaksi",
  deleteProduct: "Hapus barang",
  editProduct: "Tambah/edit barang",
  editPrice: "Ubah harga",
  salesHistory: "Riwayat penjualan",
};

interface SecuritySettingsProps {
  showToast: (message: string) => void;
  onManageStaff: () => void;
}

export default function SecuritySettings({ showToast, onManageStaff }: SecuritySettingsProps) {
  const [staffs, setStaffs] = useState<Staff[]>([]);
  const [pinOpen, setPinOpen] = useState(false);
  const owner = auth.currentUser;

  useEffect(() => {
    if (!owner) return;
    return subscribeStaff(owner.uid, setStaffs);
  }, [owner]);

  const card = "rounded-2xl border border-slate-200 bg-white p-5";

  return (
    <div className="grid max-w-5xl gap-4 lg:grid-cols-2">
      <section className={card}>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <KeyRound size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-slate-900">PIN Owner</h3>
            <p className="mt-1 text-sm text-slate-500">
              Dipakai untuk masuk sebagai owner dan membuka menu yang dikunci. Ganti secara berkala dan jangan
              dibagikan ke kasir.
            </p>
            <button type="button" onClick={() => setPinOpen(true)} className="ui-btn-primary mt-4">
              Ubah PIN Owner
            </button>
          </div>
        </div>
      </section>

      <section className={card}>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900">Perlindungan data toko</h3>
            <p className="mt-1 text-sm text-slate-500">
              Data toko hanya bisa dibuka oleh akun Google pemilik
              {owner?.email ? (
                <>
                  {" "}
                  (<span className="font-semibold text-slate-700">{owner.email}</span>)
                </>
              ) : null}
              . Perangkat kasir harus masuk dengan akun ini; staff masuk memakai PIN masing-masing.
            </p>
          </div>
        </div>
      </section>

      <section className={`${card} lg:col-span-2`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Lock size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Hak akses staff</h3>
              <p className="text-sm text-slate-500">Ringkasan menu yang boleh dibuka setiap staff.</p>
            </div>
          </div>
          <button type="button" onClick={onManageStaff} className="ui-btn-outline gap-2">
            <UserCog size={16} /> Kelola staff
          </button>
        </div>

        {staffs.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
            Belum ada staff. Tambahkan staff di menu Owner dan Staff.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {staffs.map((staff) => {
              const allowed = (Object.keys(PERMISSION_LABELS) as (keyof Staff["permissions"])[]).filter(
                (key) => staff.permissions?.[key]
              );
              return (
                <li key={staff.id} className="flex flex-col gap-2 py-3 md:flex-row md:items-center">
                  <div className="w-48 shrink-0">
                    <p className="font-semibold text-slate-900">{staff.name}</p>
                    <p className="text-xs text-slate-500">
                      {staff.role} · {staff.active === false ? "Nonaktif" : "Aktif"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {allowed.length === 0 ? (
                      <span className="text-xs text-slate-400">Tidak ada akses</span>
                    ) : (
                      allowed.map((key) => (
                        <span key={key} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          {PERMISSION_LABELS[key]}
                        </span>
                      ))
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <PinModal
        open={pinOpen}
        showToast={showToast}
        onClose={() => setPinOpen(false)}
        onSave={async (pin) => {
          if (!owner) return;
          await setOwnerPin(owner.uid, pin);
          showToast("PIN owner berhasil diperbarui.");
          setPinOpen(false);
        }}
      />
    </div>
  );
}
