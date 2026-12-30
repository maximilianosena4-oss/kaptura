import express from 'express';
import type { NextFunction, Request, Response } from 'express';

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/api/salud', (_req, res) => {
    res.json({ ok: true });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada', codigo: 'NO_ENCONTRADO' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor', codigo: 'ERROR_INTERNO' });
  });

  return app;
}
