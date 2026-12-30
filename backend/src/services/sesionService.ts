import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Deps } from '../app.js';
import { datosInvalidos, noAutorizado } from '../errores.js';
import { usuarioRepository } from '../repositories/usuarioRepository.js';
import { normalizarEmail } from '../utils/normalizar.js';

const DURACION_SEGUNDOS = 24 * 60 * 60; // RN-03: 24 horas

export function sesionService(deps: Deps) {
  return {
    // HU-02 · RN-03
    async iniciar(body: any) {
      const email = typeof body?.email === 'string' ? body.email : '';
      const password = typeof body?.password === 'string' ? body.password : '';
      if (!email || !password) throw datosInvalidos('Completá email y contraseña.');

      const usuario = await usuarioRepository.buscarPorEmail(deps.pool, normalizarEmail(email));
      const ok = usuario ? await bcrypt.compare(password, usuario.password_hash) : false;
      if (!usuario || !ok) throw noAutorizado('Email o contraseña incorrectos');

      // El vencimiento sale del reloj (no de la hora de la máquina), así se puede probar.
      const ahora = Math.floor(deps.reloj.ahora().getTime() / 1000);
      const exp = ahora + DURACION_SEGUNDOS;
      const token = jwt.sign({ sub: String(usuario.id), iat: ahora, exp }, deps.jwtSecret);
      return {
        token,
        venceEn: new Date(exp * 1000).toISOString(),
        usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email },
      };
    },
  };
}
