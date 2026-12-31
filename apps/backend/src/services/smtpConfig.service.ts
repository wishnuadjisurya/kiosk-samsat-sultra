import { config } from '../config';
import { getDb } from '../db/database';

export interface SmtpRuntimeConfig {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
}

export interface SmtpPublicConfig {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  hasPassword: boolean;
  fromName: string;
  fromEmail: string;
  source: 'database' | 'env' | 'unconfigured';
}

const SETTING_KEY = 'smtp_config';

export function getEffectiveSmtpConfig(): { cfg: SmtpRuntimeConfig; source: 'database' | 'env' | 'unconfigured' } {
  try {
    const db = getDb();
    const row = db
      .prepare('SELECT value_json FROM app_settings WHERE key = ?')
      .get(SETTING_KEY) as { value_json: string } | undefined;

    if (row?.value_json) {
      const parsed = JSON.parse(row.value_json) as Partial<SmtpRuntimeConfig>;
      const port = Number(parsed.port || 587);
      const cfg: SmtpRuntimeConfig = {
        enabled: Boolean(parsed.enabled),
        host: String(parsed.host || '').trim(),
        port,
        secure: typeof parsed.secure === 'boolean' ? parsed.secure : port === 465,
        user: String(parsed.user || '').trim(),
        pass: String(parsed.pass || ''),
        fromName: String(parsed.fromName || 'SAMSAT Digital Provinsi Sulawesi Tenggara').trim(),
        fromEmail: String(parsed.fromEmail || parsed.user || 'noreply@bapenda.sultraprov.go.id').trim(),
      };
      return { cfg, source: 'database' };
    }
  } catch {
    // fallback ke env
  }

  if (config.smtp.host || config.smtp.user) {
    return { cfg: { ...config.smtp }, source: 'env' };
  }

  return {
    cfg: { ...config.smtp },
    source: 'unconfigured',
  };
}

export function getPublicSmtpConfig(): SmtpPublicConfig {
  const { cfg, source } = getEffectiveSmtpConfig();
  return {
    enabled: cfg.enabled,
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    user: cfg.user,
    hasPassword: Boolean(cfg.pass),
    fromName: cfg.fromName,
    fromEmail: cfg.fromEmail,
    source,
  };
}

export function saveSmtpConfig(input: Partial<SmtpRuntimeConfig>): SmtpPublicConfig {
  const { cfg: existing } = getEffectiveSmtpConfig();
  const port = Number(input.port ?? existing.port ?? 587);
  const next: SmtpRuntimeConfig = {
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : existing.enabled,
    host: (input.host ?? existing.host).trim(),
    port,
    secure: input.secure !== undefined ? Boolean(input.secure) : port === 465,
    user: (input.user ?? existing.user).trim(),
    // Jika password dikosongkan di form UI, pertahankan password tersimpan sebelumnya
    pass: input.pass && input.pass.length > 0 ? input.pass : existing.pass,
    fromName: (input.fromName ?? existing.fromName ?? 'SAMSAT Digital Provinsi Sulawesi Tenggara').trim(),
    fromEmail: (input.fromEmail ?? existing.fromEmail ?? input.user ?? existing.user ?? '').trim(),
  };

  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO app_settings (key, value_json, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
  ).run(SETTING_KEY, JSON.stringify(next), now);

  return getPublicSmtpConfig();
}
