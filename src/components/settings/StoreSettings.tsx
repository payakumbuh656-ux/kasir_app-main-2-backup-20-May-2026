import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { ImagePlus, Trash2 } from "lucide-react";

/** Shrink an image to at most 256px and return it as a small PNG data URL. */
async function toLogoDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("File bukan gambar yang valid."));
      image.src = url;
    });
    const scale = Math.min(1, 256 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface StoreSettingsProps {
  setupStoreName: string;
  setSetupStoreName: Dispatch<SetStateAction<string>>;

  user: any;

  role: string;

  darkMode: boolean;
  setDarkMode: Dispatch<SetStateAction<boolean>>;

  storeLogo: string;
  setStoreLogo: Dispatch<SetStateAction<string>>;

  handleSaveStore: () => void | Promise<void>;
}

export default function StoreSettings({
  setupStoreName,
  setSetupStoreName,
  user,
  role,
  darkMode,
  storeLogo,
  setStoreLogo,
  handleSaveStore,
}: StoreSettingsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState("");
  const [saving, setSaving] = useState(false);

  const pickLogo = async (file?: File) => {
    setLogoError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) return setLogoError("Pilih file gambar (PNG atau JPG).");
    if (file.size > 5 * 1024 * 1024) return setLogoError("Ukuran gambar maksimal 5 MB.");
    try {
      setStoreLogo(await toLogoDataUrl(file));
    } catch (error) {
      setLogoError(error instanceof Error ? error.message : "Gagal membaca gambar.");
    }
  };

  return (
    <div
      className={`rounded-3xl border p-4 md:p-6 xl:p-8 max-w-3xl ${
        darkMode
          ? "bg-slate-900 border-slate-800"
          : "bg-white border-slate-200 shadow-sm"
      }`}
    >
      <div className="mb-6">
        <label className="block text-sm font-bold text-slate-600 mb-2">
          Nama Toko
        </label>

        <input
          type="text"
          value={setupStoreName}
          onChange={(e) => setSetupStoreName(e.target.value)}
          className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
        />
      </div>

      <div className="mb-6">
        <label className="block text-sm font-bold text-slate-600 mb-2">
          Logo Toko
        </label>

<input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            pickLogo(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
            {storeLogo ? (
              <img src={storeLogo} alt="Logo toko" className="h-full w-full object-contain p-1" />
            ) : (
              <span className="text-lg font-bold text-slate-400">
                {(setupStoreName || "T").trim().slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-slate-600">Tampil di halaman kasir dan login operator.</p>
            <p className="text-xs text-slate-400">PNG/JPG, otomatis diperkecil. Klik Simpan untuk menerapkan.</p>
            {logoError && <p className="mt-1 text-xs font-medium text-red-600">{logoError}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="ui-btn-outline gap-2">
              <ImagePlus size={16} /> {storeLogo ? "Ganti" : "Pilih logo"}
            </button>
            {storeLogo && (
              <button
                type="button"
                onClick={() => setStoreLogo("")}
                title="Hapus logo"
                className="ui-btn border border-red-200 bg-white px-3 text-red-600 hover:bg-red-50"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-bold text-slate-600 mb-2">
          Email Akun
        </label>

        <input
          type="text"
          value={user?.email || ""}
          disabled
          className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl"
        />
      </div>

      <div className="mb-8">
        <label className="block text-sm font-bold text-slate-600 mb-2">
          Role
        </label>

        <input
          type="text"
          value={role === "owner" ? "Owner (pemilik)" : role}
          disabled
          className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl"
        />
      </div>

      <button
        onClick={async () => {
          setSaving(true);
          try {
            await handleSaveStore();
          } finally {
            setSaving(false);
          }
        }}
        disabled={saving || !setupStoreName.trim()}
        className="w-full md:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl font-bold transition-colors"
      >
        {saving ? "Menyimpan…" : "Simpan Perubahan"}
      </button>
    </div>
  );
}
