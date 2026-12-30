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

  async listarDeIdea(db: Db, ideaId: number) {
    const r = await db.query('SELECT * FROM recordatorios WHERE idea_id = $1 ORDER BY fecha_hora, id', [ideaId]);
    return r.rows as RecordatorioFila[];
  },

  async buscar(db: Db, usuarioId: number, id: number): Promise<RecordatorioFila | undefined> {
    const r = await db.query('SELECT * FROM recordatorios WHERE id = $1 AND usuario_id = $2', [id, usuarioId]);
    return r.rows[0];
  },

  async borrar(db: Db, usuarioId: number, id: number) {
    await db.query('DELETE FROM recordatorios WHERE id = $1 AND usuario_id = $2', [id, usuarioId]);
  },

  /** RN-22: próximos pendientes (no vencidos) del usuario, con el título de su idea. */
  async proximos(db: Db, usuarioId: number, ahora: Date, cantidad: number) {
    const r = await db.query(
      `SELECT r.*, i.titulo AS idea_titulo FROM recordatorios r JOIN ideas i ON i.id = r.idea_id
       WHERE r.usuario_id = $1 AND r.estado = 'pendiente' AND r.fecha_hora > $2
       ORDER BY r.fecha_hora LIMIT $3`,
      [usuarioId, ahora, cantidad],
    );
    return r.rows as (RecordatorioFila & { idea_titulo: string })[];
  },

  async crear(db: Db, d: { ideaId: number; usuarioId: number; fechaHora: Date }, ahora: Date) {
    const r = await db.query(
      `INSERT INTO recordatorios (idea_id, usuario_id, fecha_hora, creado_en) VALUES ($1, $2, $3, $4) RETURNING *`,
      [d.ideaId, d.usuarioId, d.fechaHora, ahora],
    );
    return r.rows[0] as RecordatorioFila;
  },
};
