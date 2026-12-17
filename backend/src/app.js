import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { getUploadedMedia } from './config/appStorage.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import apiRoutes from './routes/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../uploads');
const ALLOWED_UPLOAD_FOLDERS = new Set([
  'menu',
  'qris',
  'qris-proofs',
  'cafe',
]);

const app = express();

app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

// Layani file gambar unggahan dari PostgreSQL agar persisten di Vercel Serverless
app.get(
  ['/uploads/:folder/:fileName', '/api/uploads/:folder/:fileName'],
  async (req, res, next) => {
    try {
      const folder = String(req.params.folder || '');
      const safeFile = path.basename(String(req.params.fileName || ''));
      if (!ALLOWED_UPLOAD_FOLDERS.has(folder) || !safeFile) {
        return next();
      }
      const media = await getUploadedMedia(`${folder}/${safeFile}`);
      if (!media) {
        return next();
      }
      res.setHeader('Content-Type', media.mime_type);
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      return res.send(media.content);
    } catch {
      return next();
    }
  }
);

app.use(
  '/uploads',
  express.static(uploadsDir, {
    maxAge: '7d',
    immutable: false,
  })
);
app.use(
  '/api/uploads',
  express.static(uploadsDir, {
    maxAge: '7d',
    immutable: false,
  })
);

// Pastikan endpoint finansial/API tidak di-cache oleh browser atau proxy
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  next();
});

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
