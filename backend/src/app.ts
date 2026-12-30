import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type pg from 'pg';
import { relojReal, type Reloj } from './clock/reloj.js';
import { ErrorNegocio } from './errores.js';
import { crearRutas } from './routes/index.js';

export interface Deps {
  pool: pg.Pool;
  reloj: Reloj;
  jwtSecret: string;
  rondasHash: number;
}

export function createApp(opciones: Partial<Deps> = {}) {
  const deps: Deps = {
    pool: opciones.pool as pg.Pool,
    reloj: opciones.reloj ?? relojReal,
    jwtSecret: opciones.jwtSecret ?? '',
    rondasHash: opciones.rondasHash ?? 10,
  };

  const app = express();
  app.use(express.json());

  app.get('/api/salud', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/api', crearRutas(deps));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada', codigo: 'NO_ENCONTRADO' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ErrorNegocio) {
      res.status(err.status).json({ error: err.message, codigo: err.codigo });
      return;
    }
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'El cuerpo del pedido no es un JSON válido', codigo: 'DATOS_INVALIDOS' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor', codigo: 'ERROR_INTERNO' });
  });

  return app;
}
