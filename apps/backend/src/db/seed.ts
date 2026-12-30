import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { DEFAULT_RECEIPT_CONFIG } from '@samsat-sultra/shared';
import { getDb } from './database';

export function seedDatabase(): void {
  const db = getDb();
  const now = new Date().toISOString();

  // 1. Seed Admin Users (RBAC — FR-06.4)
  const existingUsers = db.prepare('SELECT COUNT(*) as cnt FROM admin_users').get() as { cnt: number };
  if (existingUsers.cnt === 0) {
    const insertUser = db.prepare(`
      INSERT INTO admin_users (id, username, password_hash, full_name, role, uptd_name, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `);
    insertUser.run(
      'usr-admin-1',
      'admin',
      bcrypt.hashSync('Sultra2026!', 10),
      'Drs. La Ode Arman, M.Si (Admin Bapenda)',
      'admin_pusat',
      'Bapenda Provinsi Sulawesi Tenggara',
      now
    );
    insertUser.run(
      'usr-op-1',
      'operator_kdi',
      bcrypt.hashSync('Operator2026!', 10),
      'Wa Ode Siti Rahma (Operator UPTD Kendari)',
      'operator_uptd',
      'UPTD Samsat Kota Kendari',
      now
    );
    insertUser.run(
      'usr-tek-1',
      'teknisi',
      bcrypt.hashSync('Teknisi2026!', 10),
      'Muhammad Rizal (Teknisi Lapangan KIOSK)',
      'teknisi',
      'UPTD Samsat Kota Kendari',
      now
    );
  }

  // 2. Seed KIOSK Units (EGZY SELF SERVICE KIOSK P10 MAX — FR-06.2)
  const existingKiosks = db.prepare('SELECT COUNT(*) as cnt FROM kiosk_units').get() as { cnt: number };
  if (existingKiosks.cnt === 0) {
    const insertKiosk = db.prepare(`
      INSERT INTO kiosk_units (
        kiosk_id, name, uptd_code, uptd_name, kabupaten_kota, location_detail,
        device_model, app_version, ip_address, last_heartbeat_at,
        printer_status, ektp_reader_status, fp_scanner_status, fr_camera_status,
        ektp_path_enabled, fr_path_enabled, kiosk_mode_locked
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const recent = new Date(Date.now() - 15 * 1000).toISOString();

    insertKiosk.run(
      'KIOSK-KDI-01',
      'Anjungan MPP Kota Kendari #1',
      'UPTD-KDI',
      'UPTD Samsat Kota Kendari',
      'Kota Kendari',
      'Mal Pelayanan Publik (MPP) Lantai 1, Jl. Abdullah Silondae',
      'EGZY SELF SERVICE KIOSK P10 MAX',
      '1.5.0',
      '10.74.10.11',
      recent,
      'normal',
      'online',
      'online',
      'online',
      1,
      1,
      1
    );
    insertKiosk.run(
      'KIOSK-KDI-02',
      'Anjungan Kantor Bapenda Sultra',
      'UPTD-KDI',
      'UPTD Samsat Kota Kendari',
      'Kota Kendari',
      'Lobby Utama Bapenda Prov. Sultra, Jl. Haluoleo No. 24, Anduonohu',
      'EGZY SELF SERVICE KIOSK P10 MAX',
      '1.5.0',
      '10.74.10.12',
      recent,
      'near_end',
      'online',
      'online',
      'online',
      1,
      1,
      1
    );
    insertKiosk.run(
      'KIOSK-BAU-01',
      'Anjungan Samsat Kota Baubau',
      'UPTD-BAU',
      'UPTD Samsat Kota Baubau',
      'Kota Baubau',
      'Ruang Pelayanan Utama UPTD Samsat Baubau, Jl. Sultan Murhum',
      'EGZY SELF SERVICE KIOSK P10 MAX',
      '1.5.0',
      '10.74.20.11',
      recent,
      'normal',
      'online',
      'online',
      'online',
      1,
      1,
      1
    );
    insertKiosk.run(
      'KIOSK-KLK-01',
      'Anjungan Samsat Kab. Kolaka',
      'UPTD-KLK',
      'UPTD Samsat Kab. Kolaka',
      'Kabupaten Kolaka',
      'Gedung Layanan Samsat Kolaka, Jl. Pemuda No. 88',
      'EGZY SELF SERVICE KIOSK P10 MAX',
      '1.5.0',
      '10.74.30.11',
      recent,
      'paper_out',
      'online',
      'online',
      'online',
      1,
      1,
      1
    );
    insertKiosk.run(
      'KIOSK-KNW-01',
      'Anjungan Gerai Samsat Unaaha',
      'UPTD-KNW',
      'UPTD Samsat Kab. Konawe',
      'Kabupaten Konawe',
      'Kantor Pelayanan Bersama Unaaha, Jl. Inolobunggadue',
      'EGZY SELF SERVICE KIOSK P10 MAX',
      '1.4.8',
      '10.74.40.15',
      tenMinAgo,
      'offline',
      'offline',
      'offline',
      'online',
      0,
      1,
      1
    );
  }

  // 3. Seed Service Requirements (FR-05.1)
  const existingServices = db.prepare('SELECT COUNT(*) as cnt FROM service_requirements').get() as { cnt: number };
  if (existingServices.cnt === 0) {
    const insertService = db.prepare(`
      INSERT INTO service_requirements (
        id, category, title, summary, requirements_json, procedures_json, estimated_time, location_note, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const services = [
      {
        id: 'srv-tahunan',
        category: 'pengesahan_tahunan',
        title: 'Pengesahan STNK / Pajak Tahunan (1 Tahun)',
        summary:
          'Pembayaran PKB, Opsen PKB, dan SWDKLLJ tahunan. Dapat diselesaikan langsung di mesin KIOSK SAMSAT ini tanpa antre loket.',
        requirements: [
          'e-KTP Asli Pemilik Kendaraan (atau Verifikasi Wajah 1:N langsung di KIOSK)',
          'Kendaraan tidak dalam status pajak 5 tahunan dan tidak terblokir ETLE/Jual',
          'Nomor WhatsApp atau alamat Email aktif untuk pengiriman e-TBPKP resmi',
          'Saldo m-Banking / e-Wallet untuk QRIS atau Virtual Account Bank Sultra',
        ],
        procedures: [
          'Sentuh menu Cek & Bayar Pajak Kendaraan di beranda KIOSK',
          'Lakukan verifikasi biometrik via e-KTP + Sidik Jari atau Kamera Wajah',
          'Pilih kendaraan berstatus Belum Bayar dari daftar otomatis',
          'Periksa rincian tagihan, pastikan nomor WA/Email benar, lalu bayar via QRIS/VA',
          'e-TBPKP terkirim otomatis ke WA/Email & ambil Bukti Transaksi dari printer KIOSK',
        ],
        estimatedTime: '2 – 4 Menit di Mesin KIOSK',
        locationNote: 'Tersedia di seluruh unit KIOSK SAMSAT & UPTD Prov. Sultra',
      },
      {
        id: 'srv-5-tahunan',
        category: 'perpanjangan_5_tahunan',
        title: 'Perpanjangan 5 Tahunan (Ganti STNK & TNKB/Plat)',
        summary:
          'Penggantian lembar STNK dan Tanda Nomor Kendaraan Bermotor (TNKB) setiap 5 tahun sekali dengan cek fisik kendaraan.',
        requirements: [
          'e-KTP Asli & fotokopi pemilik sesuai data STNK',
          'STNK Asli dan fotokopi',
          'BPKB Asli dan fotokopi (atau surat keterangan leasing jika masih kredit)',
          'Kendaraan wajib hadir untuk gesek nomor rangka & nomor mesin (Cek Fisik)',
          'Surat Kuasa bermeterai apabila diwakilkan',
        ],
        procedures: [
          'Bawa kendaraan ke jalur Cek Fisik di kantor UPTD Samsat induk',
          'Serahkan hasil cek fisik & berkas lengkap ke loket pendaftaran 5 tahunan',
          'Lakukan pembayaran penetapan PKB, Opsen, SWDKLLJ, dan PNBP STNK/TNKB',
          'Ambil STNK baru dan plat nomor (TNKB) di loket penyerahan',
        ],
        estimatedTime: '30 – 60 Menit di Kantor UPTD Samsat',
        locationNote: 'Wajib dilakukan di Loket UPTD Samsat Induk (di luar layanan KIOSK)',
      },
      {
        id: 'srv-bbnkb',
        category: 'balik_nama',
        title: 'Bea Balik Nama Kendaraan Bermotor (BBNKB / Balik Nama)',
        summary: 'Pengalihan kepemilikan kendaraan bermotor bekas (BBNKB II) menjadi atas nama pemilik baru.',
        requirements: [
          'e-KTP Asli pemilik baru (domisili Provinsi Sulawesi Tenggara)',
          'STNK Asli & BPKB Asli',
          'Kwitansi pembelian bermeterai Rp10.000 ditandatangani penjual & pembeli',
          'Hasil Cek Fisik kendaraan dari petugas Samsat',
        ],
        procedures: [
          'Lakukan Cek Fisik kendaraan di UPTD Samsat tujuan',
          'Ajukan berkas di Loket BBNKB dan verifikasi arsip Kepolisian',
          'Bayar pajak & biaya PNBP STNK/BPKB/TNKB di kasir Bank Sultra',
          'Proses cetak STNK baru & pendaftaran perubahan BPKB di Ditlantas Polda Sultra',
        ],
        estimatedTime: '1 Hari Kerja (STNK) / 3–7 Hari Kerja (BPKB)',
        locationNote: 'UPTD Samsat Induk Kabupaten/Kota & Ditlantas Polda Sultra',
      },
      {
        id: 'srv-mutasi',
        category: 'mutasi',
        title: 'Mutasi Kendaraan (Masuk / Keluar Daerah)',
        summary: 'Perpindahan registrasi kendaraan antar kabupaten/kota atau antar provinsi.',
        requirements: [
          'e-KTP Asli pemilik sesuai alamat domisili tujuan',
          'BPKB Asli, STNK Asli, dan kwitansi jual beli (jika sekaligus balik nama)',
          'Hasil Cek Fisik kendaraan',
          'Surat Keterangan Fiskal antar daerah (untuk mutasi keluar)',
        ],
        procedures: [
          'Cabut berkas di Samsat asal & lunasi tunggakan pajak (jika ada)',
          'Bawa arsip mutasi & kendaraan untuk cek fisik di Samsat tujuan',
          'Registrasi ulang dan pembayaran PKB/SWDKLLJ/PNBP di Samsat tujuan',
        ],
        estimatedTime: '3 – 14 Hari Kerja',
        locationNote: 'Loket Mutasi UPTD Samsat Induk',
      },
      {
        id: 'srv-blokir',
        category: 'blokir_jual',
        title: 'Blokir Kendaraan Terjual (Proteksi Pajak Progresif)',
        summary:
          'Pelaporan kendaraan yang telah dijual agar tidak lagi terhitung dalam kepemilikan pajak progresif pemilik lama.',
        requirements: [
          'e-KTP Asli pemilik lama sesuai STNK',
          'Fotokopi STNK / data Nomor Polisi kendaraan yang dijual',
          'Surat Pernyataan kendaraan telah dijual bermeterai Rp10.000',
          'Bukti jual beli / kwitansi penyerahan (jika masih tersedia)',
        ],
        procedures: [
          'Isi formulir permohonan blokir jual di loket Informasi/Blokir UPTD Samsat',
          'Petugas memverifikasi NIK & data kendaraan pada sistem E-Samsat Bapenda',
          'Status kendaraan diperbarui menjadi Blokir Jual pada hari yang sama',
        ],
        estimatedTime: '10 – 15 Menit',
        locationNote: 'Loket Pelayanan Blokir UPTD Samsat se-Sultra',
      },
    ];

    for (const s of services) {
      insertService.run(
        s.id,
        s.category,
        s.title,
        s.summary,
        JSON.stringify(s.requirements),
        JSON.stringify(s.procedures),
        s.estimatedTime,
        s.locationNote,
        now
      );
    }
  }

  // 4. Seed Samsat Locations & Samsat Keliling (FR-05.2)
  const existingLocs = db.prepare('SELECT COUNT(*) as cnt FROM samsat_locations').get() as { cnt: number };
  if (existingLocs.cnt === 0) {
    const insertLoc = db.prepare(`
      INSERT INTO samsat_locations (
        id, name, type, kabupaten_kota, address, operating_hours, schedule_days, phone, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const locations = [
      [
        'loc-1',
        'UPTD Samsat Kota Kendari (Induk)',
        'UPTD Samsat',
        'Kota Kendari',
        'Jl. Haluoleo No. 24, Anduonohu, Kec. Poasia, Kota Kendari 93231',
        '08.00 – 15.00 WITA',
        'Senin – Jumat (Sabtu 08.00–12.00)',
        '(0401) 3192410',
      ],
      [
        'loc-2',
        'Gerai Samsat Mal Pelayanan Publik (MPP) Kendari',
        'Gerai Samsat',
        'Kota Kendari',
        'Gedung MPP Kota Kendari Lt. 1, Jl. Abdullah Silondae, Mandonga',
        '08.30 – 15.00 WITA',
        'Senin – Jumat',
        '(0401) 3128890',
      ],
      [
        'loc-3',
        'Samsat Keliling Kendari (Eks MTQ / Pasar Baruga)',
        'Samsat Keliling',
        'Kota Kendari',
        'Pelataran Tugu Persatuan Eks MTQ (Senin–Rabu) & Pasar Baruga (Kamis–Sabtu)',
        '08.30 – 13.30 WITA',
        'Senin – Sabtu',
        '0811-4090-1234',
      ],
      [
        'loc-4',
        'UPTD Samsat Kota Baubau',
        'UPTD Samsat',
        'Kota Baubau',
        'Jl. Sultan Murhum No. 42, Kel. Wale, Kec. Wolio, Kota Baubau',
        '08.00 – 15.00 WITA',
        'Senin – Jumat (Sabtu 08.00–12.00)',
        '(0402) 2821540',
      ],
      [
        'loc-5',
        'Samsat Keliling Pantai Kamali Baubau',
        'Samsat Keliling',
        'Kota Baubau',
        'Kawasan Pantai Kamali & Pasar Wameo, Kota Baubau',
        '09.00 – 13.30 WITA',
        'Selasa, Kamis, Sabtu',
        '0811-4090-2211',
      ],
      [
        'loc-6',
        'UPTD Samsat Kabupaten Kolaka',
        'UPTD Samsat',
        'Kabupaten Kolaka',
        'Jl. Pemuda No. 88, Kel. Balandete, Kec. Kolaka',
        '08.00 – 15.00 WITA',
        'Senin – Jumat',
        '(0405) 2321190',
      ],
      [
        'loc-7',
        'UPTD Samsat Kabupaten Konawe (Unaaha)',
        'UPTD Samsat',
        'Kabupaten Konawe',
        'Jl. Inolobunggadue II, Kel. Tuoy, Kec. Unaaha',
        '08.00 – 15.00 WITA',
        'Senin – Jumat',
        '(0408) 2421077',
      ],
      [
        'loc-8',
        'UPTD Samsat Kabupaten Muna (Raha)',
        'UPTD Samsat',
        'Kabupaten Muna',
        'Jl. Jenderal Sudirman No. 15, Kec. Katobu, Raha',
        '08.00 – 15.00 WITA',
        'Senin – Jumat',
        '(0403) 2521300',
      ],
      [
        'loc-9',
        'UPTD Samsat Kabupaten Konawe Selatan (Andoolo)',
        'UPTD Samsat',
        'Kabupaten Konawe Selatan',
        'Kompleks Perkantoran Pemda Konsel, Andoolo',
        '08.00 – 15.00 WITA',
        'Senin – Jumat',
        '(0408) 2260114',
      ],
      [
        'loc-10',
        'Samsat Pembantu Wakatobi (Wangi-Wangi)',
        'Samsat Pembantu',
        'Kabupaten Wakatobi',
        'Jl. Merdeka No. 10, Wangi-Wangi, Kab. Wakatobi',
        '08.00 – 14.30 WITA',
        'Senin – Jumat',
        '(0404) 21345',
      ],
    ];

    for (const loc of locations) {
      insertLoc.run(...loc);
    }
  }

  // 5. Seed Screensaver Banners (FR-01.2 & FR-06.4)
  const existingBanners = db.prepare('SELECT COUNT(*) as cnt FROM screensaver_banners').get() as { cnt: number };
  if (existingBanners.cnt === 0) {
    const insertBanner = db.prepare(`
      INSERT INTO screensaver_banners (id, title, subtitle, highlight_badge, accent_color, is_active, display_order)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);
    insertBanner.run(
      'bnr-1',
      'Bayar Pajak Kendaraan Tahunan Hanya 2 Menit!',
      'Cukup tap e-KTP + Sidik Jari atau Verifikasi Wajah tanpa ketik plat nomor. Bayar mudah via QRIS & Virtual Account Bank Sultra.',
      'LAYANAN MANDIRI 24/7',
      '#0F766E',
      1
    );
    insertBanner.run(
      'bnr-2',
      'e-TBPKP Resmi Langsung ke WhatsApp & Email Anda',
      'Dokumen bukti pelunasan elektronik resmi dari Bapenda Prov. Sulawesi Tenggara terkirim otomatis seketika setelah lunas.',
      'RAMAH LINGKUNGAN & RESMI',
      '#1D4ED8',
      2
    );
    insertBanner.run(
      'bnr-3',
      'Taat Pajak Membangun Bumi Anoa Sulawesi Tenggara',
      'Kontribusi PKB & Opsen PKB Anda mendukung pembangunan jalan, transportasi, dan layanan publik di seluruh Kabupaten/Kota se-Sultra.',
      'BAPENDA PROV. SULTRA',
      '#B45309',
      3
    );
  }

  // 6. Seed App Settings (Receipt Config TBD-ready)
  const existingSetting = db
    .prepare("SELECT key FROM app_settings WHERE key = 'receipt_config'")
    .get();
  if (!existingSetting) {
    db.prepare('INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
      'receipt_config',
      JSON.stringify(DEFAULT_RECEIPT_CONFIG),
      now
    );
  }

  // 7. Seed Sample Historical Transactions (for Dashboard Reporting & Reconciliation FR-06.3)
  const existingTx = db.prepare('SELECT COUNT(*) as cnt FROM transactions').get() as { cnt: number };
  if (existingTx.cnt === 0) {
    const insertTx = db.prepare(`
      INSERT INTO transactions (
        id, billing_code, kiosk_id, uptd_name, nik_masked, nama_wajib_pajak,
        vehicle_id, nopol, vehicle_summary, payment_method,
        pokok_pkb, opsen_pkb, swdkllj, denda_pkb, denda_swdkllj, biaya_admin, total_amount,
        status, qris_payload, va_number, bank_ref_no, ntpd, etbpkp_url,
        whatsapp_target, email_target, wa_delivery_status, email_delivery_status,
        delivery_retry_count, receipt_print_count, expires_at, paid_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

    const samples = [
      {
        id: 'tx-seed-001',
        billing: '7401202612240001',
        kiosk: 'KIOSK-KDI-01',
        uptd: 'UPTD Samsat Kota Kendari',
        nikMasked: '747101******0001',
        nama: 'WISHNUADJI SURYA',
        vid: 'veh-s1',
        nopol: 'DT 4821 AE',
        summary: 'Honda Vario 160 (2023)',
        method: 'qris',
        pkb: 280000,
        opsen: 184800,
        swd: 35000,
        dpkb: 0,
        dswd: 0,
        adm: 0,
        status: 'paid',
        va: null,
        ref: 'BSULTRA-QR-9981201',
        ntpd: 'NTPD-74-20261224-0001',
        wa: '6281241008811',
        email: 'wishnuadji.surya@sultramail.id',
        waStatus: 'delivered',
        emailStatus: 'delivered',
        created: hoursAgo(5),
        paid: hoursAgo(4.95),
      },
      {
        id: 'tx-seed-002',
        billing: '7401202612240002',
        kiosk: 'KIOSK-KDI-02',
        uptd: 'UPTD Samsat Kota Kendari',
        nikMasked: '747105******0008',
        nama: 'WA ODE NURUL HIDAYAH',
        vid: 'veh-s2',
        nopol: 'DT 1742 CE',
        summary: 'Toyota Avanza 1.5 G (2022)',
        method: 'va_bank_sultra',
        pkb: 1950000,
        opsen: 1287000,
        swd: 143000,
        dpkb: 0,
        dswd: 0,
        adm: 2500,
        status: 'paid',
        va: '8807740126122402',
        ref: 'BSULTRA-VA-7721094',
        ntpd: 'NTPD-74-20261224-0002',
        wa: '6285241223344',
        email: 'nurul.hidayah@gmail.com',
        waStatus: 'delivered',
        emailStatus: 'sent',
        created: hoursAgo(3.5),
        paid: hoursAgo(3.4),
      },
      {
        id: 'tx-seed-003',
        billing: '7402202612240003',
        kiosk: 'KIOSK-BAU-01',
        uptd: 'UPTD Samsat Kota Baubau',
        nikMasked: '747202******0012',
        nama: 'HASANUDDIN BUTON',
        vid: 'veh-s3',
        nopol: 'DT 6190 GG',
        summary: 'Yamaha NMAX 155 (2021)',
        method: 'qris',
        pkb: 295000,
        opsen: 194700,
        swd: 35000,
        dpkb: 14750,
        dswd: 8000,
        adm: 0,
        status: 'paid',
        va: null,
        ref: 'BSULTRA-QR-9981442',
        ntpd: 'NTPD-74-20261224-0003',
        wa: '6282190014455',
        email: null,
        waStatus: 'failed',
        emailStatus: 'skipped',
        created: hoursAgo(2),
        paid: hoursAgo(1.95),
      },
      {
        id: 'tx-seed-004',
        billing: '7403202612240004',
        kiosk: 'KIOSK-KLK-01',
        uptd: 'UPTD Samsat Kab. Kolaka',
        nikMasked: '740104******0005',
        nama: 'ANDI SYAHRIR KOLAKA',
        vid: 'veh-s4',
        nopol: 'DT 1189 BB',
        summary: 'Honda Brio Satya E (2020)',
        method: 'va_bank_sultra',
        pkb: 1420000,
        opsen: 937200,
        swd: 143000,
        dpkb: 0,
        dswd: 0,
        adm: 2500,
        status: 'pending',
        va: '8807740326122404',
        ref: null,
        ntpd: null,
        wa: '6281341559900',
        email: 'syahrir.andi@yahoo.co.id',
        waStatus: 'pending',
        emailStatus: 'pending',
        created: hoursAgo(0.4),
        paid: null,
      },
      {
        id: 'tx-seed-005',
        billing: '7401202612230099',
        kiosk: 'KIOSK-KDI-01',
        uptd: 'UPTD Samsat Kota Kendari',
        nikMasked: '747108******0044',
        nama: 'SITI RAHMAWATI',
        vid: 'veh-s5',
        nopol: 'DT 3320 FE',
        summary: 'Suzuki Ertiga GX (2019)',
        method: 'qris',
        pkb: 1650000,
        opsen: 1089000,
        swd: 143000,
        dpkb: 0,
        dswd: 0,
        adm: 0,
        status: 'failed',
        va: null,
        ref: null,
        ntpd: null,
        wa: '6285341129900',
        email: null,
        waStatus: 'skipped',
        emailStatus: 'skipped',
        created: hoursAgo(18),
        paid: null,
      },
    ];

    for (const s of samples) {
      const total = s.pkb + s.opsen + s.swd + s.dpkb + s.dswd + s.adm;
      const etbpkpUrl = s.status === 'paid' ? `/api/public/etbpkp/${s.id}` : null;
      insertTx.run(
        s.id,
        s.billing,
        s.kiosk,
        s.uptd,
        s.nikMasked,
        s.nama,
        s.vid,
        s.nopol,
        s.summary,
        s.method,
        s.pkb,
        s.opsen,
        s.swd,
        s.dpkb,
        s.dswd,
        s.adm,
        total,
        s.status,
        s.method === 'qris' ? `00020101021226580016ID.CO.BANKSULTRA.WWW01189360013500001234565204931153033605406${total}5802ID5920BAPENDA PROV SULTRA6007KENDARI62200116${s.billing}6304ABCD` : null,
        s.va,
        s.ref,
        s.ntpd,
        etbpkpUrl,
        s.wa,
        s.email,
        s.waStatus,
        s.emailStatus,
        s.waStatus === 'failed' ? 1 : 0,
        s.status === 'paid' ? 1 : 0,
        new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        s.paid,
        s.created
      );
    }
  }

  // 8. Seed Sample IKM Feedback
  const existingFb = db.prepare('SELECT COUNT(*) as cnt FROM feedbacks').get() as { cnt: number };
  if (existingFb.cnt === 0) {
    const insertFb = db.prepare(`
      INSERT INTO feedbacks (id, kiosk_id, transaction_id, rating, category, comment, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertFb.run(
      crypto.randomUUID(),
      'KIOSK-KDI-01',
      'tx-seed-001',
      5,
      'ikm_transaksi',
      'Sangat cepat! Tidak perlu ketik plat nomor, langsung muncul semua motor dan mobil saya.',
      now
    );
    insertFb.run(
      crypto.randomUUID(),
      'KIOSK-KDI-02',
      'tx-seed-002',
      5,
      'ikm_transaksi',
      'e-TBPKP langsung masuk ke WhatsApp, sangat praktis.',
      now
    );
    insertFb.run(
      crypto.randomUUID(),
      'KIOSK-BAU-01',
      'tx-seed-003',
      4,
      'ikm_umum',
      'Layar besar dan mudah dibaca untuk orang tua.',
      now
    );
  }
}
