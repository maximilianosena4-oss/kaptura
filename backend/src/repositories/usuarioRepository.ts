import type { Db } from '../db/pool.js';

export interface UsuarioFila {
  id: number;
  nombre: string;
  email: string;
  password_hash: string;
}

export const usuarioRepository = {
  async buscarPorEmail(db: Db, emailNormalizado: string): Promise<UsuarioFila | undefined> {
    const r = await db.query('SELECT id, nombre, email, password_hash FROM usuarios WHERE email_normalizado = $1', [emailNormalizado]);
    return r.rows[0];
  },

  async crear(db: Db, datos: { nombre: string; email: string; emailNormalizado: string; passwordHash: string }) {
    const r = await db.query(
      `INSERT INTO usuarios (nombre, email, email_normalizado, password_hash)
       VALUES ($1, $2, $3, $4) RETURNING id, nombre, email`,
      [datos.nombre, datos.email, datos.emailNormalizado, datos.passwordHash],
    );
    return r.rows[0] as { id: number; nombre: string; email: string };
  },
};
