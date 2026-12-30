import type { Deps } from '../app.js';
import { conflicto, noEncontrado, noPermitido } from '../errores.js';
import { aJson, ideaRepository } from '../repositories/ideaRepository.js';
import { normalizarTexto } from '../utils/normalizar.js';
import { enTransaccion } from '../db/pool.js';
import { MAXIMO_EN_DESARROLLO, puedeCambiar } from './estados.js';
import { ESTADOS, type Estado, validarEdicion, validarIdeaNueva, validarOpcion, validarProximoPaso } from './validaciones.js';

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

    // HU-05 · RN-05 a RN-07, RN-09, RN-10
    async editar(usuarioId: number, id: number, body: unknown) {
      const idea = await buscarPropia(usuarioId, id);
      if (idea.estado === 'terminada' || idea.estado === 'descartada') {
        throw noPermitido('IDEA_NO_EDITABLE', `Una idea ${idea.estado} no se puede editar.`);
      }
      const cambios = validarEdicion(body);
      const nueva = {
        titulo: cambios.titulo ?? idea.titulo,
        descripcion: cambios.descripcion ?? idea.descripcion,
        categoria: cambios.categoria ?? idea.categoria,
        prioridad: cambios.prioridad ?? idea.prioridad,
      };
      const tituloNormalizado = normalizarTexto(nueva.titulo);
      if (await ideaRepository.existeTituloActivo(deps.pool, usuarioId, tituloNormalizado, id)) throw ideaRepetida();
      try {
        return aJson(await ideaRepository.editar(deps.pool, usuarioId, id, { ...nueva, tituloNormalizado }, deps.reloj.ahora()));
      } catch (e) {
        traducirRepetida(e);
      }
    },

    // HU-06 · RN-11, RN-12, RN-13
    async cambiarEstado(usuarioId: number, id: number, body: any) {
      const hacia = validarOpcion(body?.estado, ESTADOS, 'El estado');
      return enTransaccion(deps.pool, async (tx) => {
        // Primero se bloquea al usuario: si llegan dos pedidos a la vez, el segundo espera al primero.
        await ideaRepository.bloquearUsuario(tx, usuarioId);
        const idea = await ideaRepository.buscar(tx, usuarioId, id);
        if (!idea) throw noEncontrado('La idea no existe.');
        const desde = idea.estado as Estado;

        if (!puedeCambiar(desde, hacia)) {
          throw noPermitido('CAMBIO_NO_PERMITIDO', `No se puede pasar una idea de "${desde}" a "${hacia}".`);
        }

        let proximoPaso = idea.proximo_paso;
        if (hacia === 'desarrollo') {
          proximoPaso = validarProximoPaso(body?.proximoPaso);
          const enDesarrollo = await ideaRepository.contarEnEstado(tx, usuarioId, 'desarrollo');
          if (enDesarrollo >= MAXIMO_EN_DESARROLLO) {
            throw conflicto('LIMITE_DESARROLLO', `Ya tenés ${MAXIMO_EN_DESARROLLO} ideas en desarrollo. Terminá o pausá alguna antes.`);
          }
        }
        if (hacia === 'analisis') proximoPaso = null; // RN-13

        const fila = await ideaRepository.cambiarEstado(tx, usuarioId, id, { estado: hacia, proximoPaso }, deps.reloj.ahora());
        return aJson(fila);
      });
    },

    async detalle(usuarioId: number, id: number) {
      return aJson(await buscarPropia(usuarioId, id));
    },
  };
}
