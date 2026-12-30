import { Router } from 'express';
import type { Deps } from '../app.js';
import { crearAuth } from '../middleware/auth.js';
import { usuarioController } from '../controllers/usuarioController.js';
import { sesionController } from '../controllers/sesionController.js';
import { ideaController } from '../controllers/ideaController.js';
import { recordatorioController } from '../controllers/recordatorioController.js';
import { resumenController } from '../controllers/resumenController.js';

export function crearRutas(deps: Deps) {
  const r = Router();
  const auth = crearAuth(deps);
  const usuarios = usuarioController(deps);
  const sesion = sesionController(deps);
  const ideas = ideaController(deps);
  const recordatorios = recordatorioController(deps);
  const resumen = resumenController(deps);

  // Públicas
  r.post('/usuarios', usuarios.registrar);
  r.post('/sesion', sesion.iniciar);

  // Con token (RN-04)
  r.get('/ideas', auth, ideas.listar);
  r.post('/ideas', auth, ideas.crear);
  r.get('/ideas/:id', auth, ideas.detalle);
  r.patch('/ideas/:id', auth, ideas.editar);
  r.post('/ideas/:id/estado', auth, ideas.cambiarEstado);
  r.post('/ideas/:id/recordatorios', auth, recordatorios.agregar);
  r.delete('/recordatorios/:id', auth, recordatorios.borrar);
  r.get('/resumen', auth, resumen.obtener);

  return r;
}
