import type { Deps } from '../app.js';
import { partesEnArgentina, argentinaAUtc, utcAArgentinaTexto } from '../clock/zona.js';
import { enTransaccion } from '../db/pool.js';
import { conflicto, datosInvalidos, noEncontrado, noPermitido } from '../errores.js';
import { ideaRepository } from '../repositories/ideaRepository.js';
import { recordatorioRepository, type RecordatorioFila } from '../repositories/recordatorioRepository.js';

const MINUTO_MS = 60_000;
export const MINUTOS_DE_ANTICIPACION = 15; // RN-17
export const DIAS_MAXIMOS = 90; // RN-17
export const HORA_DESDE = 8 * 60; // RN-17: 08:00 (en minutos del día)
export const HORA_HASTA = 22 * 60; // RN-17: 22:00 incluida
export const MAXIMO_POR_IDEA = 2; // RN-18
export const SEPARACION_MINUTOS = 30; // RN-19

export function recordatorioAJson(f: RecordatorioFila, ahora: Date) {
  const vencido = f.estado === 'pendiente' && f.fecha_hora.getTime() <= ahora.getTime(); // RN-21
  return {
    id: f.id,
    ideaId: f.idea_id,
    fechaHora: f.fecha_hora.toISOString(),
    fechaHoraArgentina: utcAArgentinaTexto(f.fecha_hora),
    estado: vencido ? 'vencido' : f.estado,
  };
}

export function recordatorioService(deps: Deps) {
  return {
    // HU-08 · RN-16 a RN-20
    async agregar(usuarioId: number, ideaId: number, body: any) {
      // RN-16: se escribe en hora de Argentina y se guarda en UTC
      const instante = argentinaAUtc(typeof body?.fechaHora === 'string' ? body.fechaHora : '');
      if (!instante) throw datosInvalidos('La fecha y hora no es válida. Formato: AAAA-MM-DDTHH:mm (hora de Argentina).');

      return enTransaccion(deps.pool, async (tx) => {
        await ideaRepository.bloquearUsuario(tx, usuarioId); // dos pedidos a la vez hacen fila (RN-18, RN-19)
        const idea = await ideaRepository.buscar(tx, usuarioId, ideaId);
        if (!idea) throw noEncontrado('La idea no existe.');
        if (idea.estado === 'terminada' || idea.estado === 'descartada') {
          throw noPermitido('IDEA_CERRADA', `No se pueden agregar recordatorios a una idea ${idea.estado}.`); // RN-20
        }

        // RN-17: ventana de tiempo y horario (medido en hora de Argentina)
        const ahora = deps.reloj.ahora();
        const diferencia = instante.getTime() - ahora.getTime();
        if (diferencia < MINUTOS_DE_ANTICIPACION * MINUTO_MS) {
          throw datosInvalidos(`El recordatorio tiene que ser al menos ${MINUTOS_DE_ANTICIPACION} minutos después de ahora.`);
        }
        if (diferencia > DIAS_MAXIMOS * 24 * 60 * MINUTO_MS) {
          throw datosInvalidos(`El recordatorio puede ser como mucho a ${DIAS_MAXIMOS} días.`);
        }
        const { hora, minuto } = partesEnArgentina(instante);
        const minutosDelDia = hora * 60 + minuto;
        if (minutosDelDia < HORA_DESDE || minutosDelDia > HORA_HASTA) {
          throw datosInvalidos('Los recordatorios tienen que ser entre las 08:00 y las 22:00 (hora de Argentina).');
        }

        // RN-18
        if ((await recordatorioRepository.contarPendientesDeIdea(tx, ideaId, ahora)) >= MAXIMO_POR_IDEA) {
          throw conflicto('LIMITE_RECORDATORIOS', `Esta idea ya tiene ${MAXIMO_POR_IDEA} recordatorios pendientes.`);
        }
        // RN-19
        if (await recordatorioRepository.hayOtroCerca(tx, usuarioId, instante, SEPARACION_MINUTOS, ahora)) {
          throw conflicto('RECORDATORIO_CERCANO', `Ya tenés un recordatorio a menos de ${SEPARACION_MINUTOS} minutos de ese horario.`);
        }

        const fila = await recordatorioRepository.crear(tx, { ideaId, usuarioId, fechaHora: instante }, ahora);
        return recordatorioAJson(fila, ahora);
      });
    },

    // HU-09 · RN-21
    async borrar(usuarioId: number, id: number) {
      const rec = await recordatorioRepository.buscar(deps.pool, usuarioId, id);
      if (!rec) throw noEncontrado('El recordatorio no existe.');
      if (rec.estado !== 'pendiente') throw noPermitido('RECORDATORIO_CANCELADO', 'Ese recordatorio ya está cancelado.');
      await recordatorioRepository.borrar(deps.pool, usuarioId, id);
    },
  };
}
