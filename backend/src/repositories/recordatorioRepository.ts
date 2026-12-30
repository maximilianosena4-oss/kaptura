import type { Db } from '../db/pool.js';

export const recordatorioRepository = {
  /** RN-15: al descartar o terminar una idea, sus recordatorios pendientes se cancelan. */
  async cancelarPendientesDeIdea(db: Db, ideaId: number) {
    await db.query(`UPDATE recordatorios SET estado = 'cancelado' WHERE idea_id = $1 AND estado = 'pendiente'`, [ideaId]);
  },
};
