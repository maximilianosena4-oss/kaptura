import pg from 'pg';

/** Lo mínimo que necesitan los repositories: el pool o un cliente dentro de una transacción. */
export type Db = Pick<pg.Pool, 'query'>;

export function crearPool(connectionString: string) {
  // Neon y Render piden SSL; en local no hace falta.
  const ssl = /localhost|127\.0\.0\.1/.test(connectionString) ? false : { rejectUnauthorized: false };
  return new pg.Pool({ connectionString, ssl });
}

/** Corre fn dentro de una transacción (BEGIN/COMMIT, y ROLLBACK si algo falla). */
export async function enTransaccion<T>(pool: pg.Pool, fn: (cliente: pg.PoolClient) => Promise<T>): Promise<T> {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await fn(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (e) {
    await cliente.query('ROLLBACK');
    throw e;
  } finally {
    cliente.release();
  }
}
