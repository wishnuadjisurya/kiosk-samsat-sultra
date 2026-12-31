import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config';

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dir = path.dirname(config.dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  dbInstance = new DatabaseSync(config.dbPath);
  dbInstance.exec('PRAGMA journal_mode = WAL;');
  dbInstance.exec('PRAGMA foreign_keys = ON;');
  initSchema(dbInstance);
  return dbInstance;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin_pusat', 'operator_uptd', 'teknisi')),
      uptd_name TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kiosk_units (
      kiosk_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      uptd_code TEXT NOT NULL,
      uptd_name TEXT NOT NULL,
      kabupaten_kota TEXT NOT NULL,
      location_detail TEXT NOT NULL,
      device_model TEXT NOT NULL,
      app_version TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      last_heartbeat_at TEXT NOT NULL,
      printer_status TEXT NOT NULL DEFAULT 'normal',
      ektp_reader_status TEXT NOT NULL DEFAULT 'online',
      fp_scanner_status TEXT NOT NULL DEFAULT 'online',
      fr_camera_status TEXT NOT NULL DEFAULT 'online',
      ektp_path_enabled INTEGER NOT NULL DEFAULT 1,
      fr_path_enabled INTEGER NOT NULL DEFAULT 1,
      kiosk_mode_locked INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      billing_code TEXT UNIQUE NOT NULL,
      kiosk_id TEXT NOT NULL,
      uptd_name TEXT NOT NULL,
      nik_masked TEXT NOT NULL,
      nama_wajib_pajak TEXT NOT NULL,
      vehicle_id TEXT NOT NULL,
      nopol TEXT NOT NULL,
      vehicle_summary TEXT NOT NULL,
      payment_method TEXT NOT NULL CHECK(payment_method IN ('qris', 'va_bank_sultra')),
      pokok_pkb INTEGER NOT NULL,
      opsen_pkb INTEGER NOT NULL,
      swdkllj INTEGER NOT NULL,
      denda_pkb INTEGER NOT NULL,
      denda_swdkllj INTEGER NOT NULL,
      biaya_admin INTEGER NOT NULL,
      total_amount INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending', 'paid', 'failed', 'expired')),
      qris_payload TEXT,
      va_number TEXT,
      bank_ref_no TEXT,
      ntpd TEXT,
      etbpkp_url TEXT,
      whatsapp_target TEXT,
      email_target TEXT,
      wa_delivery_status TEXT NOT NULL DEFAULT 'skipped',
      email_delivery_status TEXT NOT NULL DEFAULT 'skipped',
      delivery_retry_count INTEGER NOT NULL DEFAULT 0,
      receipt_print_count INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      paid_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS service_requirements (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      requirements_json TEXT NOT NULL,
      procedures_json TEXT NOT NULL,
      estimated_time TEXT NOT NULL,
      location_note TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS samsat_locations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      kabupaten_kota TEXT NOT NULL,
      address TEXT NOT NULL,
      operating_hours TEXT NOT NULL,
      schedule_days TEXT NOT NULL,
      phone TEXT,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS screensaver_banners (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      highlight_badge TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      image_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS feedbacks (
      id TEXT PRIMARY KEY,
      kiosk_id TEXT NOT NULL,
      transaction_id TEXT,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      category TEXT NOT NULL,
      comment TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      detail TEXT,
      created_at TEXT NOT NULL
    );
  `);

  // Migrasi aman untuk database yang sudah ada (tambah kolom image_url bila belum ada)
  try {
    db.exec('ALTER TABLE screensaver_banners ADD COLUMN image_url TEXT;');
  } catch {
    // Kolom sudah ada
  }
}
