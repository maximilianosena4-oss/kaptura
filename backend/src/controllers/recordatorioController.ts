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
  };
}
