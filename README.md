# Aplikasi Anjungan Mandiri (KIOSK) SAMSAT Provinsi Sulawesi Tenggara

Implementasi MVP lengkap (monorepo TypeScript) mengacu pada **User Requirements Document (URD) v1.5 — Aplikasi KIOSK SAMSAT Provinsi Sulawesi Tenggara** (Bapenda Provinsi Sulawesi Tenggara / Tim Pembina Samsat) serta spesifikasi perangkat **EGZY SELF SERVICE KIOSK P10 MAX** (Android 12, layar potret 27" `1080×1920`, printer thermal 80mm auto-cutter, KTP Reader nirkontak SAM Dukcapil + FP Scanner, kamera FR 1080p, MDM Lock Task Mode).

## Struktur Monorepo

```
kiosk-samsat-sultra/
├── packages/
│   └── shared/          # Domain types (FR-01..FR-06), formatter IDR/WITA, validasi WA/Email, masking UU PDP, builder ESC/POS 80mm
├── apps/
│   ├── backend/         # Express + TypeScript + SQLite (node:sqlite) API Gateway, Adapter Pattern (Bapenda, Bank Sultra, Biometrik, WA/Email), Export .xlsx & .pdf
│   ├── kiosk/           # Aplikasi Android KIOSK (React Native / Expo — jalan di Android & Web preview 9:16) + Kotlin Native Module bridges untuk EGZY P10 MAX
│   └── admin-web/       # Dashboard Monitoring Admin Bapenda (React + Vite + Tailwind CSS + RBAC)
```

## Pemetaan Kebutuhan URD v1.5

| Kode | Modul | Lokasi Implementasi |
| :--- | :--- | :--- |
| **FR-01** | Beranda, Screensaver, Idle Timeout 60s + 15s countdown, Status Koneksi & Printer | `apps/kiosk/src/screens/HomeScreen.tsx`, `HeaderBar.tsx`, `IdleManager.tsx` |
| **FR-02** | Verifikasi Biometrik Terpisah (Jalur A: e-KTP + FP Match-on-Card; Jalur B: Face Recognition 1:N otomatis NIK tanpa input NIK), batas 3x + pindah jalur, Graceful Fallback | `BiometricSelectScreen.tsx`, `EktpVerifyScreen.tsx`, `FaceVerifyScreen.tsx`, `apps/backend/src/adapters/biometric.adapter.ts` |
| **FR-03** | Daftar Kendaraan Otomatis by NIK (tanpa input plat nomor), status Belum Bayar aktif / Sudah Lunas & 5 Tahunan & Blokir ETLE non-aktif, rincian PKB/Opsen/SWDKLLJ/Denda | `VehicleListScreen.tsx`, `TaxDetailScreen.tsx`, `apps/backend/src/adapters/bapenda.adapter.ts` |
| **FR-04** | Persetujuan tagihan (tanpa cetak tagihan), input/konfirmasi WA atau Email (minimal 1 wajib), QRIS Dinamis & VA Bank Sultra + polling real-time, e-TBPKP otomatis + retry, cetak Bukti Transaksi 80mm (cetak ulang maks 1x) | `TaxDetailScreen.tsx`, `PaymentScreen.tsx`, `SuccessScreen.tsx`, `packages/shared/src/escpos.ts`, `bankSultra.adapter.ts`, `notification.adapter.ts` |
| **FR-05** | Syarat Berkas 5 Layanan Samsat, Direktori UPTD & Jadwal Samsat Keliling se-Sultra (filter Kab/Kota), Pengaduan & Survei IKM + QR Code | `InfoServiceScreen.tsx`, `ComplaintSurveyScreen.tsx` |
| **FR-06** | Menu Admin Mesin KIOSK (ketuk logo 5x + PIN), Dashboard Monitoring Unit real-time, Laporan Transaksi & Rekonsiliasi + ekspor Excel (.xlsx) & PDF, CMS Konten & RBAC | `AdminKioskScreen.tsx`, `apps/admin-web/src/pages/*`, `apps/backend/src/routes/admin.routes.ts` |

## Cara Menjalankan Lokal

1. **Install dependencies & build shared package**
   ```bash
   npm install
   npm run build:shared
   ```
2. **Jalankan Backend API Gateway** (`http://localhost:4000`)
   ```bash
   npm run dev:backend
   ```
3. **Jalankan Dashboard Monitoring Admin Web** (`http://localhost:5173`)
   ```bash
   npm run dev:admin
   ```
4. **Jalankan Aplikasi KIOSK** (Web Preview potret di `http://localhost:8081` atau Android emulator/EGZY P10 MAX)
   ```bash
   npm run dev:kiosk:web
   # atau untuk Android:
   npm run dev:kiosk:android
   ```

## Akun & PIN Demo (MVP)

- **Menu Admin Mesin KIOSK (FR-06.1)**: Ketuk logo `ST` di kiri atas layar KIOSK sebanyak **5 kali**, masukkan PIN: `123456`
- **Dashboard Monitoring Admin (RBAC)**:
  - Admin Pusat Bapenda: `admin` / `Sultra2026!`
  - Operator UPTD Kendari: `operator_kdi` / `Operator2026!`
  - Teknisi Lapangan: `teknisi` / `Teknisi2026!`

## Integrasi Produksi (Swap dari Mock ke Live)

- **Backend External Adapters**: Ganti implementasi di `apps/backend/src/adapters/` (`bapenda.adapter.ts`, `bankSultra.adapter.ts`, `biometric.adapter.ts`, `notification.adapter.ts`) dan atur `ADAPTER_MODE=live` di `.env`.
- **Hardware EGZY P10 MAX (Android 12)**: Jalankan `npx expo prebuild --platform android` pada `apps/kiosk`, lalu daftarkan 3 Kotlin Native Module yang sudah disiapkan di `apps/kiosk/android-native/` (`KioskLockModule.kt`, `ThermalPrinterModule.kt`, `EktpReaderModule.kt`) beserta SDK `.aar` resmi KTP Reader & FR vendor.
