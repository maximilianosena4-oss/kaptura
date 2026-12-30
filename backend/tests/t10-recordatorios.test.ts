import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { pool, prepararBase, limpiarBase, appDeTest, usuarioConToken, crearIdea, cambiarEstado, agregarRecordatorio, ideaEnDesarrollo, nuevoToken } from './helpers.js';

// El reloj de los tests arranca el miércoles 13/01/2027 a las 10:00 de Argentina (13:00 UTC).
async function preparar() {
  const { app, reloj } = appDeTest();
  const token = await usuarioConToken(app);
  const idea = (await crearIdea(app, token, { titulo: 'App de gastos' })).body;
  const agregar = (fechaHora: string, id = idea.id, t = token) => agregarRecordatorio(app, t, id, fechaHora);
  return { app, reloj, token, idea, agregar };
}

describe('T-10 recordatorios (HU-08)', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('RN-16 guarda en UTC la hora escrita en hora de Argentina', async () => {
    const { agregar, idea } = await preparar();
    const res = await agregar('2027-01-13T18:00');
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      ideaId: idea.id,
      fechaHora: '2027-01-13T21:00:00.000Z',
      fechaHoraArgentina: '2027-01-13T18:00',
      estado: 'pendiente',
    });
  });

  it('RN-17 a 10 minutos de ahora no se puede (mínimo 15)', async () => {
    const { agregar } = await preparar();
    const res = await agregar('2027-01-13T10:10');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/15 minutos/);
  });

  it('RN-17 a 15 minutos justos sí se puede', async () => {
    const { agregar } = await preparar();
    expect((await agregar('2027-01-13T10:15')).status).toBe(201);
  });

  it('RN-17 una hora que ya pasó no se puede', async () => {
    const { agregar } = await preparar();
    expect((await agregar('2027-01-12T18:00')).status).toBe(400);
  });

  it('RN-17 el horario es de 08:00 a 22:00 de Argentina (22:00 incluida)', async () => {
    const { agregar } = await preparar();
    expect((await agregar('2027-01-14T07:59')).status).toBe(400);
    expect((await agregar('2027-01-14T08:00')).status).toBe(201);
    expect((await agregar('2027-01-14T22:00')).status).toBe(201);
    const tarde = await agregar('2027-01-15T22:01');
    expect(tarde.status).toBe(400);
    expect(tarde.body.error).toMatch(/08:00 y las 22:00/);
  });

  it('RN-16 y RN-17 las 23:00 de Argentina no valen aunque en UTC sean las 02:00 del día siguiente', async () => {
    const { agregar } = await preparar();
    expect((await agregar('2027-01-14T23:00')).status).toBe(400);
  });

  it('RN-17 como mucho a 90 días', async () => {
    const { agregar } = await preparar();
    expect((await agregar('2027-04-13T10:00')).status).toBe(201); // 90 días justos
    expect((await agregar('2027-04-14T10:00')).status).toBe(400); // 91 días
  });

  it('RN-16 una fecha con formato inválido da 400', async () => {
    const { agregar } = await preparar();
    expect((await agregar('14/01/2027 18:00')).status).toBe(400);
    expect((await agregar('')).status).toBe(400);
  });

  it('RN-18 una idea no puede tener más de 2 recordatorios pendientes (409)', async () => {
    const { agregar } = await preparar();
    await agregar('2027-01-14T10:00');
    await agregar('2027-01-15T10:00');
    const res = await agregar('2027-01-16T10:00');
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/2 recordatorios/);
  });

  it('RN-18 los recordatorios vencidos no cuentan para el límite de 2', async () => {
    const { agregar, reloj, idea, app } = await preparar();
    await agregar('2027-01-13T10:30');
    await agregar('2027-01-13T12:00');
    reloj.avanzar({ horas: 2, minutos: 30 }); // 12:30: los dos ya vencieron
    const token = await nuevoToken(app);
    expect((await agregarRecordatorio(app, token, idea.id, '2027-01-13T14:00')).status).toBe(201);
  });

  it('RN-19 dos recordatorios del usuario a menos de 30 minutos no se permiten, aunque sean de ideas distintas', async () => {
    const { app, token, agregar } = await preparar();
    const otra = (await crearIdea(app, token, { titulo: 'Curso de inglés' })).body;
    await agregar('2027-01-14T18:00');
    const res = await agregar('2027-01-14T18:20', otra.id);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/30 minutos/);
    expect((await agregar('2027-01-14T17:40', otra.id)).status).toBe(409);
  });

  it('RN-19 a 30 minutos justos sí se permite', async () => {
    const { app, token, agregar } = await preparar();
    const otra = (await crearIdea(app, token, { titulo: 'Curso de inglés' })).body;
    await agregar('2027-01-14T18:00');
    expect((await agregar('2027-01-14T18:30', otra.id)).status).toBe(201);
  });

  it('RN-19 la separación es por usuario: otro usuario puede poner uno a la misma hora', async () => {
    const { app, agregar } = await preparar();
    await agregar('2027-01-14T18:00');
    const otro = await usuarioConToken(app, 'otro@mail.com');
    const suya = (await crearIdea(app, otro, { titulo: 'Idea del otro' })).body;
    expect((await agregarRecordatorio(app, otro, suya.id, '2027-01-14T18:00')).status).toBe(201);
  });

  it('RN-20 no se agregan recordatorios a una idea descartada (422)', async () => {
    const { app, token, idea, agregar } = await preparar();
    await cambiarEstado(app, token, idea.id, 'descartada');
    expect((await agregar('2027-01-14T18:00')).status).toBe(422);
  });

  it('RN-20 no se agregan recordatorios a una idea terminada (422)', async () => {
    const { app, token, agregar } = await preparar();
    const idea = await ideaEnDesarrollo(app, token, 'Curso de inglés');
    await cambiarEstado(app, token, idea.id, 'terminada');
    expect((await agregar('2027-01-14T18:00', idea.id)).status).toBe(422);
  });

  it('RN-04 no se agregan recordatorios a una idea ajena (404)', async () => {
    const { app, agregar, idea } = await preparar();
    const otro = await usuarioConToken(app, 'otro@mail.com');
    expect((await agregar('2027-01-14T18:00', idea.id, otro)).status).toBe(404);
  });
});
