import type { Deps } from '../app.js';
import { conflicto, noEncontrado, noPermitido } from '../errores.js';
import { aJson, DIA_MS, DIAS_PARA_REACTIVAR, ideaRepository } from '../repositories/ideaRepository.js';
import { recordatorioRepository } from '../repositories/recordatorioRepository.js';
import { recordatorioAJson } from './recordatorioService.js';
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

    // HU-06, HU-07 · RN-09, RN-11 a RN-15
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
        if (hacia === 'analisis' || hacia === 'descartada') proximoPaso = null; // RN-13

        const ahora = deps.reloj.ahora();
        let descartadaEn = idea.descartada_en;
        let terminadaEn = idea.terminada_en;

        if (desde === 'descartada' && hacia === 'nueva') {
          // RN-14: reactivar solo hasta 7 días después del descarte, y sin repetir título (RN-09)
          const limite = idea.descartada_en!.getTime() + DIAS_PARA_REACTIVAR * DIA_MS;
          if (ahora.getTime() > limite) {
            throw noPermitido('IDEA_ARCHIVADA', `La idea se descartó hace más de ${DIAS_PARA_REACTIVAR} días y quedó archivada.`);
          }
          if (await ideaRepository.existeTituloActivo(tx, usuarioId, idea.titulo_normalizado, id)) throw ideaRepetida();
          descartadaEn = null;
        }
        if (hacia === 'descartada' || hacia === 'terminada') {
          // RN-15: se guarda la fecha y se cancelan los recordatorios pendientes
          if (hacia === 'descartada') descartadaEn = ahora;
          else terminadaEn = ahora;
          await recordatorioRepository.cancelarPendientesDeIdea(tx, id);
        }

        try {
          const fila = await ideaRepository.cambiarEstado(tx, usuarioId, id, { estado: hacia, proximoPaso, descartadaEn, terminadaEn }, ahora);
          return aJson(fila);
        } catch (e) {
          traducirRepetida(e);
        }
      });
    },

    async detalle(usuarioId: number, id: number) {
      const idea = await buscarPropia(usuarioId, id);
      const ahora = deps.reloj.ahora();
      const recordatorios = (await recordatorioRepository.listarDeIdea(deps.pool, id)).map((f) => recordatorioAJson(f, ahora));
      return { ...aJson(idea), recordatorios };
    },
  };
}
