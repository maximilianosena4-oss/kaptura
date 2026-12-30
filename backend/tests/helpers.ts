import dotenv from 'dotenv';
import pg from 'pg';
import { runMigrations } from '../src/db/migrate.js';

dotenv.config({ path: '.env.test', quiet: true });

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error('Falta TEST_DATABASE_URL (ver .env.example). Tiene que ser una base solo para pruebas.');
}

export const pool = new pg.Pool({ connectionString: url });

let migrado = false;
export async function prepararBase() {
  if (!migrado) {
    await runMigrations(pool);
    migrado = true;
  }
}

export async function limpiarBase() {
  await pool.query('TRUNCATE recordatorios, ideas, usuarios RESTART IDENTITY CASCADE');
}
