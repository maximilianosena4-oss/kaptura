import type { Request, Response } from 'express';
import type { Deps } from '../app.js';
import { usuarioService } from '../services/usuarioService.js';

export function usuarioController(deps: Deps) {
  const servicio = usuarioService(deps);
  return {
    async registrar(req: Request, res: Response) {
      const usuario = await servicio.registrar(req.body);
      res.status(201).json(usuario);
    },
  };
}
