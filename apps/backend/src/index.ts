import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { config } from './config';
import { seedDatabase } from './db/seed';
import { kioskRouter } from './routes/kiosk.routes';
import { adminRouter } from './routes/admin.routes';
import { publicRouter } from './routes/public.routes';

seedDatabase();

const app = express();
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '12mb' }));
app.use('/assets', express.static(path.join(process.cwd(), 'public')));

app.use('/api/public', publicRouter);
app.use('/api/kiosk', kioskRouter);
app.use('/api/admin', adminRouter);

app.get('/', (_req, res) => {
  res.json({
    name: 'API Gateway KIOSK SAMSAT Provinsi Sulawesi Tenggara',
    version: '1.5.0',
    docs: {
      health: '/api/public/health',
      kiosk: '/api/kiosk/*',
      admin: '/api/admin/*',
    },
  });
});

app.listen(config.port, () => {
  console.log(
    `[SAMSAT-SULTRA API] Berjalan di http://localhost:${config.port} (ADAPTER_MODE=${config.adapterMode})`
  );
});
