import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, isMongoConnected } from './server/config/db.ts';
import authRoutes from './server/routes/authRoutes.ts';
import locationRoutes from './server/routes/locationRoutes.ts';
import navigationRoutes from './server/routes/navigationRoutes.ts';
import pathRoutes from './server/routes/pathRoutes.ts';
import { seedDatabaseIfEmpty } from './server/services/repository.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  await connectDB();
  await seedDatabaseIfEmpty();

  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // API Routes
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      storage: isMongoConnected() ? 'mongodb' : 'local-store',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/locations', locationRoutes);
  app.use('/api/paths', pathRoutes);
  app.use('/api/navigation', navigationRoutes);

  app.post('/api/contact', (req, res) => {
    const { name, email, subject, message } = req.body ?? {};
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof message !== 'string' ||
      message.trim().length < 5
    ) {
      res.status(400).json({ error: 'Please fill in your name, valid email, and message.' });
      return;
    }
    res.status(201).json({
      received: true,
      ticketId: `CW-${Date.now().toString().slice(-6)}`,
      message: `Thank you, ${name.trim()}. Your inquiry regarding "${subject || 'Campus Navigation'}" has been logged with Campus Operations.`,
    });
  });

  // Error handler for API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.info(`[Server] CampusWay full-stack server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
