import bcrypt from 'bcryptjs';
import type { Deps } from '../app.js';
import { conflicto } from '../errores.js';
import { usuarioRepository } from '../repositories/usuarioRepository.js';
import { normalizarEmail } from '../utils/normalizar.js';
import { validarRegistro } from './validaciones.js';

export function usuarioService(deps: Deps) {
  return {
    // HU-01 · RN-01, RN-02
    async registrar(body: unknown) {
      const { nombre, email, password } = validarRegistro(body);
      const emailNormalizado = normalizarEmail(email);
      if (await usuarioRepository.buscarPorEmail(deps.pool, emailNormalizado)) {
        throw conflicto('EMAIL_REPETIDO', 'Ese email ya está registrado.');
      }
      const passwordHash = await bcrypt.hash(password, deps.rondasHash);
      try {
        return await usuarioRepository.crear(deps.pool, { nombre, email, emailNormalizado, passwordHash });
      } catch (e: any) {
        // Dos registros iguales al mismo tiempo: la base (UNIQUE) frena al segundo.
        if (e?.code === '23505') throw conflicto('EMAIL_REPETIDO', 'Ese email ya está registrado.');
        throw e;
      }
    },
  };
}
