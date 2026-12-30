import type { Request, Response } from 'express';
import type { Deps } from '../app.js';
import type { ConUsuario } from '../middleware/auth.js';
import { resumenService } from '../services/resumenService.js';

export function resumenController(deps: Deps) {
  const servicio = resumenService(deps);
  return {
    async obtener(req: Request, res: Response) {
      res.json(await servicio.obtener((req as ConUsuario).usuarioId));
    },
  };
}
