import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Reloj } from '../clock/reloj.js';
import { noAutorizado } from '../errores.js';

export interface ConUsuario extends Request {
  usuarioId: number;
}

/** RN-04: el "patovica". Sin token válido (o vencido según el reloj) no se pasa. */
export function crearAuth({ jwtSecret, reloj }: { jwtSecret: string; reloj: Reloj }) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const [tipo, token] = (req.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) return next(noAutorizado());
    try {
      const datos = jwt.verify(token, jwtSecret, {
        clockTimestamp: Math.floor(reloj.ahora().getTime() / 1000),
      }) as jwt.JwtPayload;
      (req as ConUsuario).usuarioId = Number(datos.sub);
      next();
    } catch {
      next(noAutorizado('La sesión no es válida o venció. Volvé a iniciar sesión.'));
    }
  };
}
