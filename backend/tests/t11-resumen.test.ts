import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { pool, prepararBase, limpiarBase, appDeTest, usuarioConToken, crearIdea, cambiarEstado, agregarRecordatorio, ideaEnDesarrollo, nuevoToken } from './helpers.js';

async function preparar() {
  const { app, reloj } = appDeTest();
  const token = await usuarioConToken(app);
  const idea = (await crearIdea(app, token, { titulo: 'App de gastos' })).body;
  return { app, reloj, token, idea };
}

const detalle = (app: any, token: string, id: number) => request(app).get(`/api/ideas/${id}`).set('Authorization', `Bearer ${token}`);
const borrar = (app: any, token: string, id: number) => request(app).delete(`/api/recordatorios/${id}`).set('Authorization', `Bearer ${token}`);
const resumen = (app: any, token: string) => request(app).get('/api/resumen').set('Authorization', `Bearer ${token}`);

describe('T-11 borrar recordatorio, vencidos y resumen (HU-09, HU-10)', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('el detalle de la idea trae sus recordatorios ordenados por fecha', async () => {
    const { app, token, idea } = await preparar();
    await agregarRecordatorio(app, token, idea.id, '2027-01-15T10:00');
    await agregarRecordatorio(app, token, idea.id, '2027-01-14T10:00');
    const res = await detalle(app, token, idea.id);
    expect(res.body.recordatorios.map((r: any) => r.fechaHoraArgentina)).toEqual(['2027-01-14T10:00', '2027-01-15T10:00']);
  });

  it('RN-21 un recordatorio cuya hora ya pasó se muestra como vencido', async () => {
    const { app, token, idea, reloj } = await preparar();
    await agregarRecordatorio(app, token, idea.id, '2027-01-13T11:00');
    reloj.avanzar({ horas: 2 });
    const res = await detalle(app, token, idea.id);
    expect(res.body.recordatorios[0].estado).toBe('vencido');
  });

  it('RN-21 se puede borrar un recordatorio pendiente (204) y deja de aparecer', async () => {
    const { app, token, idea } = await preparar();
    const rec = (await agregarRecordatorio(app, token, idea.id, '2027-01-14T10:00')).body;
    expect((await borrar(app, token, rec.id)).status).toBe(204);
    expect((await detalle(app, token, idea.id)).body.recordatorios).toEqual([]);
  });

  it('RN-21 un recordatorio cancelado no se borra (422)', async () => {
    const { app, token, idea } = await preparar();
    const rec = (await agregarRecordatorio(app, token, idea.id, '2027-01-14T10:00')).body;
    await cambiarEstado(app, token, idea.id, 'descartada');
    expect((await borrar(app, token, rec.id)).status).toBe(422);
  });

  it('RN-04 no se puede borrar el recordatorio de otro usuario (404)', async () => {
    const { app, token, idea } = await preparar();
    const rec = (await agregarRecordatorio(app, token, idea.id, '2027-01-14T10:00')).body;
    const otro = await usuarioConToken(app, 'otro@mail.com');
    expect((await borrar(app, otro, rec.id)).status).toBe(404);
  });

  it('RN-22 el resumen cuenta las ideas de cada estado (incluidos los que están en 0)', async () => {
    const { app, token, idea } = await preparar();
    await cambiarEstado(app, token, idea.id, 'descartada');
    await crearIdea(app, token, { titulo: 'Nueva uno' });
    await crearIdea(app, token, { titulo: 'Nueva dos' });
    const enDesarrollo = await ideaEnDesarrollo(app, token, 'En marcha');
    const terminada = await ideaEnDesarrollo(app, token, 'Ya hecha');
    await cambiarEstado(app, token, terminada.id, 'terminada');
    const res = await resumen(app, token);
    expect(res.status).toBe(200);
    expect(res.body.porEstado).toEqual({ nueva: 2, analisis: 0, desarrollo: 1, terminada: 1, descartada: 1 });
    expect(enDesarrollo.estado).toBe('desarrollo');
  });

  it('RN-22 muestra los próximos 5 recordatorios pendientes, del más cercano al más lejano, con el título de la idea', async () => {
    const { app, token, idea } = await preparar();
    const otra = (await crearIdea(app, token, { titulo: 'Curso de inglés' })).body;
    const tercera = (await crearIdea(app, token, { titulo: 'Arreglar la moto' })).body;
    await agregarRecordatorio(app, token, idea.id, '2027-01-16T10:00');
    await agregarRecordatorio(app, token, idea.id, '2027-01-14T10:00');
    await agregarRecordatorio(app, token, otra.id, '2027-01-15T10:00');
    await agregarRecordatorio(app, token, otra.id, '2027-01-18T10:00');
    await agregarRecordatorio(app, token, tercera.id, '2027-01-17T10:00');
    await agregarRecordatorio(app, token, tercera.id, '2027-01-19T10:00');
    const res = await resumen(app, token);
    expect(res.body.proximosRecordatorios).toHaveLength(5);
    expect(res.body.proximosRecordatorios.map((r: any) => r.fechaHoraArgentina.slice(0, 10))).toEqual([
      '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17', '2027-01-18',
    ]);
    expect(res.body.proximosRecordatorios[0].ideaTitulo).toBe('App de gastos');
  });

  it('RN-22 el resumen no muestra vencidos, cancelados ni recordatorios de otro usuario', async () => {
    const { app, token, idea, reloj } = await preparar();
    const otra = (await crearIdea(app, token, { titulo: 'Curso de inglés' })).body;
    await agregarRecordatorio(app, token, idea.id, '2027-01-13T11:00'); // va a vencer
    await agregarRecordatorio(app, token, otra.id, '2027-01-14T10:00'); // se cancela
    await agregarRecordatorio(app, token, idea.id, '2027-01-15T10:00'); // queda
    await cambiarEstado(app, token, otra.id, 'descartada');
    const otro = await usuarioConToken(app, 'otro@mail.com');
    const suya = (await crearIdea(app, otro, { titulo: 'Del otro' })).body;
    await agregarRecordatorio(app, otro, suya.id, '2027-01-14T12:00');
    reloj.avanzar({ horas: 2 });
    const res = await resumen(app, await nuevoToken(app));
    expect(res.body.proximosRecordatorios.map((r: any) => r.fechaHoraArgentina)).toEqual(['2027-01-15T10:00']);
  });

  it('RN-04 el resumen necesita token (401)', async () => {
    const { app } = await preparar();
    expect((await request(app).get('/api/resumen')).status).toBe(401);
  });
});
