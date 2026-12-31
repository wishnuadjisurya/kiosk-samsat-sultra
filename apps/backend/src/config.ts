import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const smtpPort = Number(process.env.SMTP_PORT || 587);

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'samsat-sultra-dev-jwt-secret-change-in-prod',
  kioskApiKey: process.env.KIOSK_API_KEY || 'sultra-kiosk-p10max-api-key-2026',
  kioskAdminPin: process.env.KIOSK_ADMIN_PIN || '123456',
  adapterMode: (process.env.ADAPTER_MODE || 'mock') as 'mock' | 'live',
  publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://localhost:4000',
  dbPath: process.env.DB_PATH || path.join(process.cwd(), 'data', 'samsat-sultra.db'),
  bapendaApiUrl: process.env.BAPENDA_API_URL || '',
  bankSultraApiUrl: process.env.BANK_SULTRA_API_URL || '',
  frEngineApiUrl: process.env.FR_ENGINE_API_URL || '',
  smtp: {
    enabled:
      process.env.SMTP_ENABLED === 'true' ||
      Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
    host: process.env.SMTP_HOST || '',
    port: smtpPort,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : smtpPort === 465,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    fromName: process.env.SMTP_FROM_NAME || 'SAMSAT Digital Provinsi Sulawesi Tenggara',
    fromEmail: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || 'noreply@bapenda.sultraprov.go.id',
  },
};
