import { Router } from 'express';
import type { Deps } from '../app.js';
import { usuarioController } from '../controllers/usuarioController.js';
import { sesionController } from '../controllers/sesionController.js';

export function crearRutas(deps: Deps) {
  const r = Router();
  const usuarios = usuarioController(deps);
  const sesion = sesionController(deps);

  // Públicas
  r.post('/usuarios', usuarios.registrar);
  r.post('/sesion', sesion.iniciar);

  return r;
}
