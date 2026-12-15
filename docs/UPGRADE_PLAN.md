# IndoTech POS V2: Rencana Refactor & Upgrade

**Masalah:** Firebase Spark sering kena limit (50k read/hari dipakai bareng ±7 client), Apotek Zaid lemot, struk di tablet tertahan di dialog "mencari printer", `App.tsx` 4.344 baris dengan 94 `useState`, Firestore rules terbuka untuk publik.

**Target:** satu kode untuk Web, APK (Capacitor), dan EXE (Electron). Read Firebase turun drastis, aplikasi cepat, struk 58mm tercetak tanpa dialog.

Setiap fase di-deploy terpisah, dan client lama tetap jalan di setiap fase.

---

## Fase 0: Pengaman (1–2 hari) ⚠️ wajib duluan
- [ ] Kerjakan di branch `v2` (bukan `main`) dan rapikan file backup (`App.tsx.backup*`, `package.json.backup*`).
- [ ] **Firestore rules:** user hanya boleh mengakses `users/{uid}` miliknya sendiri, dan staff mengikuti owner.
- [ ] Ekspor/backup data semua client sebelum mulai.
- [ ] Ukur pemakaian read per client di Firebase Console sebagai data pembanding sebelum upgrade.

## Fase 1: Hemat Read & Kecepatan (3–5 hari): target limit hilang
- [ ] `transactions` dan `movements` hanya dimuat untuk hari ini. Riwayat dimuat per halaman (`limit` + `startAfter`) sesuai filter tanggal.
- [ ] Hapus listener transaksi ganda di `useCashDashboard`.
- [ ] **Ringkasan harian** (`dailySummary/{tanggal}`) di-update setiap transaksi, sehingga dashboard dan laporan owner cukup membaca 1 dokumen per hari, bukan ribuan.
- [ ] Produk: data disimpan di cache lokal dan hanya perubahan yang disinkronkan (`where updatedAt > lastSync`), bukan memuat ulang seluruh katalog setiap kali aplikasi dibuka.
- [ ] Matikan `getAnalytics` jika tidak dipakai.
- [ ] Uji dengan data sebesar Apotek Zaid.

## Fase 2: Pecah App.tsx (5–7 hari)
Struktur per fitur:
```
src/
  app/            App.tsx tipis: routing view + providers
  features/
    pos/          kasir, keranjang, checkout
    stock/        produk, restock, movement
    history/      riwayat & retur
    dashboard/    kas & laporan owner
    settings/     toko, staff, printer, struk
  data/           repository Firestore (satu-satunya tempat query)
  stores/         state global (Zustand) menggantikan 94 useState
  printing/       mesin struk (lihat Fase 3)
```
- [ ] Pindahkan satu view per commit: `pos` → `stock` → `history` → `dashboard` → `settings`.
- [ ] Gunakan lazy load per view agar startup lebih ringan.
- [ ] Setelah setiap view dipindah: `npm run build` hijau dan dites manual.

## Fase 3: Mesin Struk ESC/POS 58mm (4–6 hari)
- [ ] `ReceiptBuilder`: data struk → perintah ESC/POS (32 kolom, bold, center, garis, potong kertas, logo opsional).
- [ ] Driver dipilih otomatis sesuai platform:
  | Platform | Driver | Dialog? |
  |---|---|---|
  | APK | Bluetooth Classic (SPP) via plugin Capacitor | Tidak |
  | EXE | Electron: USB/Bluetooth/printer Windows | Tidak |
  | Web + Android | RawBT intent | Tidak |
  | Web + printer BLE | Web Bluetooth | Tidak (pilih printer sekali) |
  | Web PC | `window.print()` + panduan `--kiosk-printing` | Tidak (jika di-setting) |
- [ ] Menu Pengaturan → Printer: pilih printer, cetak tes, simpan printer default.
- [ ] Siapkan cadangan jika printer tidak tersambung: tampilkan pratinjau atau kirim struk lewat WhatsApp.

## Fase 4: APK & EXE (4–6 hari)
- [ ] APK: Capacitor Android, login Google native, izin Bluetooth, ikon dan splash screen, build `.apk` siap dibagikan.
- [ ] EXE: sambungkan `ElectronPrinter`, auto-update lewat GitHub Releases (sudah ada konfigurasinya).
- [ ] Web tetap di Vercel. Ketiga versi dibangun dari kode yang sama.

## Fase 5: Offline-first & Operasional (lanjutan)
- [ ] Kasir tetap bisa berjualan saat offline, lalu antrean disinkronkan saat online (cache Firestore sudah aktif, tinggal UX-nya).
- [ ] Indikator status sinkronisasi.
- [ ] Backup otomatis terjadwal per client.
- [ ] Putuskan strategi kuota: tetap Spark setelah Fase 1, pindah ke Blaze, atau pisah project per client.

---

## Urutan Rilis ke Client
1. Fase 0 + 1, lalu deploy web. Masalah limit dan lemot (Apotek Zaid) langsung terasa membaik.
2. Fase 3 (struk) + APK beta, uji di tablet Apotek Zaid.
3. Fase 2 berjalan bertahap di belakang layar, tanpa perubahan tampilan.
4. EXE + offline-first.

## Butuh dari Anda
- Model printer "Blueprint" untuk cek dukungan BLE/SPP.
- Akses data contoh, atau perkiraan jumlah produk dan transaksi per hari di Apotek Zaid.
- Konfirmasi: tetap di Firebase Spark untuk sekarang?
