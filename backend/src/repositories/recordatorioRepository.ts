import type { Db } from '../db/pool.js';

export interface RecordatorioFila {
  id: number;
  idea_id: number;
  usuario_id: number;
  fecha_hora: Date;
  estado: string;
  creado_en: Date;
}

export const recordatorioRepository = {
  /** RN-15: al descartar o terminar una idea, sus recordatorios pendientes se cancelan. */
  async cancelarPendientesDeIdea(db: Db, ideaId: number) {
    await db.query(`UPDATE recordatorios SET estado = 'cancelado' WHERE idea_id = $1 AND estado = 'pendiente'`, [ideaId]);
  },

  /** RN-18: pendientes de la idea que todavía no vencieron. */
  async contarPendientesDeIdea(db: Db, ideaId: number, ahora: Date) {
    const r = await db.query(
      `SELECT count(*)::int AS n FROM recordatorios WHERE idea_id = $1 AND estado = 'pendiente' AND fecha_hora > $2`,
      [ideaId, ahora],
    );
    return r.rows[0].n as number;
  },

  /** RN-19: ¿hay otro pendiente (no vencido) del usuario a menos de `minutos` de ese instante? */
  async hayOtroCerca(db: Db, usuarioId: number, instante: Date, minutos: number, ahora: Date) {
    const r = await db.query(
      `SELECT 1 FROM recordatorios
       WHERE usuario_id = $1 AND estado = 'pendiente' AND fecha_hora > $4
         AND abs(extract(epoch FROM (fecha_hora - $2::timestamptz))) < $3 * 60`,
      [usuarioId, instante, minutos, ahora],
    );
    return (r.rowCount ?? 0) > 0;
  },

  async crear(db: Db, d: { ideaId: number; usuarioId: number; fechaHora: Date }, ahora: Date) {
    const r = await db.query(
      `INSERT INTO recordatorios (idea_id, usuario_id, fecha_hora, creado_en) VALUES ($1, $2, $3, $4) RETURNING *`,
      [d.ideaId, d.usuarioId, d.fechaHora, ahora],
    );
    return r.rows[0] as RecordatorioFila;
  },
};
