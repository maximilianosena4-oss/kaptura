import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { pool, prepararBase, limpiarBase, appDeTest, usuarioConToken, crearIdea, cambiarEstado, ideaEnDesarrollo } from './helpers.js';

describe('T-13 datos que necesita el front', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('RN-11 cada idea dice a qué estados puede pasar', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    const nueva = (await crearIdea(app, token, { titulo: 'Nueva' })).body;
    expect(nueva.cambiosPermitidos).toEqual(['analisis', 'descartada']);
    const enDesarrollo = await ideaEnDesarrollo(app, token, 'En marcha');
    expect(enDesarrollo.cambiosPermitidos).toEqual(['terminada', 'analisis', 'descartada']);
    const terminada = (await cambiarEstado(app, token, enDesarrollo.id, 'terminada')).body;
    expect(terminada.cambiosPermitidos).toEqual([]);
  });
});
