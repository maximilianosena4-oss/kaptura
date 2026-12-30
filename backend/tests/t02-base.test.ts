import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { pool, prepararBase, limpiarBase } from './helpers.js';

async function crearUsuario(email = 'maxi@mail.com') {
  const r = await pool.query(
    `INSERT INTO usuarios (nombre, email, email_normalizado, password_hash) VALUES ('Maxi', $1, lower($1), 'hash') RETURNING id`,
    [email],
  );
  return r.rows[0].id as number;
}

async function crearIdea(usuarioId: number, titulo: string, estado = 'nueva') {
  return pool.query(
    `INSERT INTO ideas (usuario_id, titulo, titulo_normalizado, estado) VALUES ($1, $2, lower($2), $3) RETURNING *`,
    [usuarioId, titulo, estado],
  );
}

describe('T-02 base de datos y migraciones', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('crea las tres tablas', async () => {
    const r = await pool.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('usuarios','ideas','recordatorios')`,
    );
    expect(r.rows.map((f) => f.table_name).sort()).toEqual(['ideas', 'recordatorios', 'usuarios']);
  });

  it('RN-01 la base no acepta dos usuarios con el mismo email normalizado', async () => {
    await crearUsuario('Maxi@Mail.com');
    await expect(crearUsuario('maxi@mail.com')).rejects.toThrow();
  });

  it('RN-08 una idea sin estado ni prioridad queda nueva, media y categoría otra', async () => {
    const u = await crearUsuario();
    const r = await pool.query(
      `INSERT INTO ideas (usuario_id, titulo, titulo_normalizado) VALUES ($1, 'Idea', 'idea') RETURNING *`,
      [u],
    );
    expect(r.rows[0]).toMatchObject({ estado: 'nueva', prioridad: 'media', categoria: 'otra' });
  });

  it('RN-07 la base rechaza una categoría que no existe', async () => {
    const u = await crearUsuario();
    await expect(
      pool.query(`INSERT INTO ideas (usuario_id, titulo, titulo_normalizado, categoria) VALUES ($1,'A','a','cualquiera')`, [u]),
    ).rejects.toThrow();
  });

  it('RN-11 la base rechaza un estado que no existe', async () => {
    const u = await crearUsuario();
    await expect(crearIdea(u, 'Idea', 'pausada')).rejects.toThrow();
  });

  it('RN-09 la base no deja dos ideas activas con el mismo título normalizado del mismo usuario', async () => {
    const u = await crearUsuario();
    await crearIdea(u, 'App de gastos');
    await expect(crearIdea(u, 'App de gastos')).rejects.toThrow();
  });

  it('RN-09 sí deja repetir el título si la anterior está descartada', async () => {
    const u = await crearUsuario();
    await crearIdea(u, 'App de gastos', 'descartada');
    const r = await crearIdea(u, 'App de gastos');
    expect(r.rowCount).toBe(1);
  });

  it('RN-09 dos usuarios distintos pueden tener el mismo título', async () => {
    const a = await crearUsuario('a@mail.com');
    const b = await crearUsuario('b@mail.com');
    await crearIdea(a, 'App de gastos');
    const r = await crearIdea(b, 'App de gastos');
    expect(r.rowCount).toBe(1);
  });

  it('correr las migraciones dos veces no rompe nada', async () => {
    const { runMigrations } = await import('../src/db/migrate.js');
    await expect(runMigrations(pool)).resolves.not.toThrow();
  });
});
