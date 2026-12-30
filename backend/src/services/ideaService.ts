import type { Deps } from '../app.js';
import { conflicto, noEncontrado } from '../errores.js';
import { aJson, ideaRepository } from '../repositories/ideaRepository.js';
import { normalizarTexto } from '../utils/normalizar.js';
import { ESTADOS, validarIdeaNueva, validarOpcion } from './validaciones.js';

const ideaRepetida = () => conflicto('IDEA_REPETIDA', 'Ya tenés una idea activa con ese título.');

/** Si la base frena un título repetido (dos pedidos a la vez), se responde igual que el control normal. */
export function traducirRepetida(e: any): never {
  if (e?.code === '23505') throw ideaRepetida();
  throw e;
}

export function idValido(valor: string) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw noEncontrado('La idea no existe.');
  return id;
}

export function ideaService(deps: Deps) {
  async function buscarPropia(usuarioId: number, id: number) {
    const idea = await ideaRepository.buscar(deps.pool, usuarioId, id);
    if (!idea) throw noEncontrado('La idea no existe.'); // RN-04: la de otro "no existe"
    return idea;
  }

  return {
    buscarPropia,

    // HU-03 · RN-05 a RN-09
    async crear(usuarioId: number, body: unknown) {
      const datos = validarIdeaNueva(body);
      const tituloNormalizado = normalizarTexto(datos.titulo);
      if (await ideaRepository.existeTituloActivo(deps.pool, usuarioId, tituloNormalizado)) throw ideaRepetida();
      try {
        const fila = await ideaRepository.crear(deps.pool, usuarioId, { ...datos, tituloNormalizado }, deps.reloj.ahora());
        return aJson(fila);
      } catch (e) {
        traducirRepetida(e);
      }
    },

    // HU-04
    async listar(usuarioId: number, estado: unknown) {
      if (estado !== undefined) validarOpcion(estado, ESTADOS, 'El estado');
      const filas = await ideaRepository.listar(deps.pool, usuarioId, estado as string | undefined);
      return filas.map(aJson);
    },

    async detalle(usuarioId: number, id: number) {
      return aJson(await buscarPropia(usuarioId, id));
    },
  };
}
