// Lightweight splash: CSS-only animation around the IndoTech POS logo.
export default function AppLoader({ label = "Memuat data toko" }: { label?: string }) {
  return (
    <div className="h-dvh flex flex-col items-center justify-center bg-[#f4f5f9]" role="status" aria-live="polite">
      <div className="relative grid h-28 w-28 place-items-center">
        <svg className="absolute inset-0 h-full w-full animate-spin [animation-duration:1.4s]" viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="46" fill="none" stroke="#e0e7ff" strokeWidth="3" />
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="#4f46e5"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="70 220"
          />
        </svg>
        <img src="icon-192x192.png" alt="IndoTech POS" className="loader-logo h-16 w-16 object-contain" />
      </div>

      <div className="mt-6 text-center">
        <div className="text-base font-bold text-slate-900">IndoTech POS</div>
        <div className="mt-1 text-sm text-slate-500">
          {label}
          <span className="loader-dots" />
        </div>
      </div>

      <div className="mt-5 h-1 w-40 overflow-hidden rounded-full bg-indigo-100">
        <div className="loader-bar h-full w-1/3 rounded-full bg-indigo-600" />
      </div>
    </div>
  );
}
