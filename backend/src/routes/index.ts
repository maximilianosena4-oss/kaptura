import { Router } from 'express';
import type { Deps } from '../app.js';
import { usuarioController } from '../controllers/usuarioController.js';

export function crearRutas(deps: Deps) {
  const r = Router();
  const usuarios = usuarioController(deps);

  r.post('/usuarios', usuarios.registrar);

  return r;
}
