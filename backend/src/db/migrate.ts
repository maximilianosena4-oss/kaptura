import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import type pg from 'pg';
import { crearPool, enTransaccion } from './pool.js';

const carpeta = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'migrations');

/** Aplica, en orden, las migraciones que todavía no se corrieron. Se puede correr muchas veces. */
export async function runMigrations(pool: pg.Pool) {
  await pool.query('CREATE TABLE IF NOT EXISTS migraciones (nombre TEXT PRIMARY KEY, aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now())');
  const archivos = (await readdir(carpeta)).filter((f) => f.endsWith('.sql')).sort();
  const aplicadas = new Set((await pool.query('SELECT nombre FROM migraciones')).rows.map((f) => f.nombre));
  for (const archivo of archivos) {
    if (aplicadas.has(archivo)) continue;
    const sql = await readFile(path.join(carpeta, archivo), 'utf8');
    await enTransaccion(pool, async (c) => {
      await c.query(sql);
      await c.query('INSERT INTO migraciones (nombre) VALUES ($1)', [archivo]);
    });
    console.log(`Migración aplicada: ${archivo}`);
  }
}

// npm run migrate
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('Falta DATABASE_URL en el .env');
    process.exit(1);
  }
  const pool = crearPool(url);
  runMigrations(pool)
    .then(() => console.log('Base al día.'))
    .finally(() => pool.end());
}
