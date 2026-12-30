import { createPool, initializeDatabase } from './database.mjs';

const pool = createPool();
try {
  await initializeDatabase(pool);
  console.log('Reservation schema is ready.');
} catch (error) {
  console.error('Reservation schema setup failed:', error?.code ?? 'unknown_error');
  process.exitCode = 1;
} finally {
  await pool.end();
}
