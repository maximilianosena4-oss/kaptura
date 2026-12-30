import type { Request, Response } from 'express';
import type { Deps } from '../app.js';
import type { ConUsuario } from '../middleware/auth.js';
import { idValido, ideaService } from '../services/ideaService.js';

const uid = (req: Request) => (req as ConUsuario).usuarioId;

export function ideaController(deps: Deps) {
  const servicio = ideaService(deps);
  return {
    async crear(req: Request, res: Response) {
      res.status(201).json(await servicio.crear(uid(req), req.body));
    },
    async listar(req: Request, res: Response) {
      res.json(await servicio.listar(uid(req), req.query.estado));
    },
    async editar(req: Request, res: Response) {
      res.json(await servicio.editar(uid(req), idValido(String(req.params.id)), req.body));
    },
    async cambiarEstado(req: Request, res: Response) {
      res.json(await servicio.cambiarEstado(uid(req), idValido(String(req.params.id)), req.body));
    },
    async detalle(req: Request, res: Response) {
      res.json(await servicio.detalle(uid(req), idValido(String(req.params.id))));
    },
  };
}
