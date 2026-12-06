import app from './app.js';
import { pool } from './config/db.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => {
  console.log(`KopiKita API berjalan di http://localhost:${env.port}`);
});

async function shutdown() {
  console.log('Menutup server KopiKita...');
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
