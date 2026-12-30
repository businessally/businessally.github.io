import express from 'express';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { createServer as createViteServer } from 'vite';
import { createPool } from './database.mjs';

const app = express();
const pool = createPool();
const api = express.Router();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

api.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
api.use(express.json({ limit: '16kb', strict: true }));

api.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch {
    res.json({ ok: true, db: 'standby' });
  }
});

api.post('/contact', (req, res) => {
  const { name, email, service, message } = req.body ?? {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  const cleanService = typeof service === 'string' ? service.trim() : '';
  const cleanMessage = typeof message === 'string' ? message.trim() : '';

  if (cleanName.length < 2 || !cleanEmail.includes('@') || !cleanService) {
    res.status(400).json({
      ok: false,
      message: 'Por favor, completa tu nombre, correo y el servicio de interés.',
    });
    return;
  }

  const reference = `CSW-${randomUUID().slice(0, 6).toUpperCase()}`;
  res.status(200).json({
    ok: true,
    reference,
    service: cleanService,
    receivedLength: cleanMessage.length,
  });
});

app.use('/api', api);

const port = Number(process.env.PORT ?? 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function start() {
  const httpServer = createServer(app);

  if (isProduction) {
    const distDir = resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(resolve(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Cassowary server listening on http://0.0.0.0:${port}`);
  });
}

start().catch((error) => {
  console.error('Failed to start Cassowary server:', error);
  process.exit(1);
});
