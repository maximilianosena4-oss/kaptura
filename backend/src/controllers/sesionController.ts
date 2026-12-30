import type { Request, Response } from 'express';
import type { Deps } from '../app.js';
import { sesionService } from '../services/sesionService.js';

export function sesionController(deps: Deps) {
  const servicio = sesionService(deps);
  return {
    async iniciar(req: Request, res: Response) {
      res.json(await servicio.iniciar(req.body));
    },
  };
}
