import type { Deps } from '../app.js';
import { ideaRepository } from '../repositories/ideaRepository.js';
import { recordatorioRepository } from '../repositories/recordatorioRepository.js';
import { recordatorioAJson } from './recordatorioService.js';
import { ESTADOS } from './validaciones.js';

const CANTIDAD_PROXIMOS = 5; // RN-22

export function resumenService(deps: Deps) {
  return {
    // HU-10 · RN-22
    async obtener(usuarioId: number) {
      const ahora = deps.reloj.ahora();
      const filas = await ideaRepository.contarPorEstado(deps.pool, usuarioId);
      const porEstado = Object.fromEntries(ESTADOS.map((e) => [e, 0])) as Record<string, number>;
      for (const fila of filas) porEstado[fila.estado] = fila.n;

      const proximos = await recordatorioRepository.proximos(deps.pool, usuarioId, ahora, CANTIDAD_PROXIMOS);
      return {
        porEstado,
        proximosRecordatorios: proximos.map((f) => ({ ...recordatorioAJson(f, ahora), ideaTitulo: f.idea_titulo })),
      };
    },
  };
}
