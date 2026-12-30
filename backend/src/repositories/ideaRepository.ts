import type { Db } from '../db/pool.js';
import { TRANSICIONES } from '../services/estados.js';
import type { Estado } from '../services/validaciones.js';

export const DIAS_PARA_REACTIVAR = 7; // RN-14
export const DIA_MS = 24 * 60 * 60 * 1000;

export interface IdeaFila {
  id: number;
  usuario_id: number;
  titulo: string;
  titulo_normalizado: string;
  descripcion: string;
  categoria: string;
  prioridad: string;
  estado: string;
  proximo_paso: string | null;
  creada_en: Date;
  actualizada_en: Date;
  descartada_en: Date | null;
  terminada_en: Date | null;
}

/** Cómo sale una idea en la API. */
export function aJson(f: IdeaFila) {
  return {
    id: f.id,
    titulo: f.titulo,
    descripcion: f.descripcion,
    categoria: f.categoria,
    prioridad: f.prioridad,
    estado: f.estado,
    proximoPaso: f.proximo_paso,
    creadaEn: f.creada_en,
    actualizadaEn: f.actualizada_en,
    descartadaEn: f.descartada_en,
    terminadaEn: f.terminada_en,
    // RN-11: a qué estados puede pasar (el front arma los botones con esto, no con reglas propias)
    cambiosPermitidos: TRANSICIONES[f.estado as Estado] ?? [],
    // RN-14: hasta cuándo se puede reactivar una descartada (7 días desde el descarte)
    reactivableHasta: f.estado === 'descartada' && f.descartada_en ? new Date(f.descartada_en.getTime() + DIAS_PARA_REACTIVAR * DIA_MS) : null,
  };
}

// Todas las consultas filtran por usuario_id (RN-04).
export const ideaRepository = {
  async crear(db: Db, usuarioId: number, d: { titulo: string; tituloNormalizado: string; descripcion: string; categoria: string; prioridad: string }, ahora: Date) {
    const r = await db.query(
      `INSERT INTO ideas (usuario_id, titulo, titulo_normalizado, descripcion, categoria, prioridad, creada_en, actualizada_en)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $7) RETURNING *`,
      [usuarioId, d.titulo, d.tituloNormalizado, d.descripcion, d.categoria, d.prioridad, ahora],
    );
    return r.rows[0] as IdeaFila;
  },

  async listar(db: Db, usuarioId: number, estado?: string) {
    const r = estado
      ? await db.query('SELECT * FROM ideas WHERE usuario_id = $1 AND estado = $2 ORDER BY creada_en DESC, id DESC', [usuarioId, estado])
      : await db.query('SELECT * FROM ideas WHERE usuario_id = $1 ORDER BY creada_en DESC, id DESC', [usuarioId]);
    return r.rows as IdeaFila[];
  },

  async buscar(db: Db, usuarioId: number, id: number): Promise<IdeaFila | undefined> {
    const r = await db.query('SELECT * FROM ideas WHERE id = $1 AND usuario_id = $2', [id, usuarioId]);
    return r.rows[0];
  },

  async editar(db: Db, usuarioId: number, id: number, d: { titulo: string; tituloNormalizado: string; descripcion: string; categoria: string; prioridad: string }, ahora: Date) {
    const r = await db.query(
      `UPDATE ideas SET titulo = $3, titulo_normalizado = $4, descripcion = $5, categoria = $6, prioridad = $7, actualizada_en = $8
       WHERE id = $1 AND usuario_id = $2 RETURNING *`,
      [id, usuarioId, d.titulo, d.tituloNormalizado, d.descripcion, d.categoria, d.prioridad, ahora],
    );
    return r.rows[0] as IdeaFila;
  },

  /** Bloquea la fila del usuario hasta el fin de la transacción: los pedidos simultáneos del mismo usuario hacen fila (RN-12). */
  async bloquearUsuario(db: Db, usuarioId: number) {
    await db.query('SELECT id FROM usuarios WHERE id = $1 FOR UPDATE', [usuarioId]);
  },

  async contarEnEstado(db: Db, usuarioId: number, estado: string) {
    const r = await db.query('SELECT count(*)::int AS n FROM ideas WHERE usuario_id = $1 AND estado = $2', [usuarioId, estado]);
    return r.rows[0].n as number;
  },

  async cambiarEstado(
    db: Db,
    usuarioId: number,
    id: number,
    d: { estado: string; proximoPaso: string | null; descartadaEn: Date | null; terminadaEn: Date | null },
    ahora: Date,
  ) {
    const r = await db.query(
      `UPDATE ideas SET estado = $3, proximo_paso = $4, descartada_en = $5, terminada_en = $6, actualizada_en = $7
       WHERE id = $1 AND usuario_id = $2 RETURNING *`,
      [id, usuarioId, d.estado, d.proximoPaso, d.descartadaEn, d.terminadaEn, ahora],
    );
    return r.rows[0] as IdeaFila;
  },

  /** RN-22: cantidad de ideas del usuario por estado. */
  async contarPorEstado(db: Db, usuarioId: number) {
    const r = await db.query('SELECT estado, count(*)::int AS n FROM ideas WHERE usuario_id = $1 GROUP BY estado', [usuarioId]);
    return r.rows as { estado: string; n: number }[];
  },

  /** ¿Hay otra idea activa (no descartada) con ese título normalizado? (RN-09) */
  async existeTituloActivo(db: Db, usuarioId: number, tituloNormalizado: string, excepto?: number) {
    const r = await db.query(
      `SELECT 1 FROM ideas WHERE usuario_id = $1 AND titulo_normalizado = $2 AND estado <> 'descartada' AND id <> $3`,
      [usuarioId, tituloNormalizado, excepto ?? 0],
    );
    return (r.rowCount ?? 0) > 0;
  },
};
