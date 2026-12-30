import type { Request, Response } from 'express';
import type { Deps } from '../app.js';
import type { ConUsuario } from '../middleware/auth.js';
import { idValido } from '../services/ideaService.js';
import { recordatorioService } from '../services/recordatorioService.js';

const uid = (req: Request) => (req as ConUsuario).usuarioId;

export function recordatorioController(deps: Deps) {
  const servicio = recordatorioService(deps);
  return {
    async agregar(req: Request, res: Response) {
      res.status(201).json(await servicio.agregar(uid(req), idValido(String(req.params.id)), req.body));
    },
    async borrar(req: Request, res: Response) {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(404).json({ error: 'El recordatorio no existe.', codigo: 'NO_ENCONTRADO' });
        return;
      }
      await servicio.borrar(uid(req), id);
      res.status(204).end();
    },
  };
}
