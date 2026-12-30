import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { pool, prepararBase, limpiarBase, appDeTest, usuarioConToken, crearIdea, cambiarEstado, ideaEnDesarrollo, nuevoToken } from './helpers.js';

async function preparar() {
  const { app, reloj } = appDeTest();
  const token = await usuarioConToken(app);
  const idea = (await crearIdea(app, token, { titulo: 'App de gastos' })).body;
  return { app, reloj, token, idea };
}

async function recordatorioDirecto(ideaId: number, cuando: string) {
  const u = (await pool.query('SELECT usuario_id FROM ideas WHERE id = $1', [ideaId])).rows[0].usuario_id;
  await pool.query(`INSERT INTO recordatorios (idea_id, usuario_id, fecha_hora) VALUES ($1, $2, $3)`, [ideaId, u, cuando]);
}

describe('T-09 descartar, terminar y reactivar (HU-07)', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('RN-15 al descartar se guarda la fecha del descarte (según el reloj)', async () => {
    const { app, token, idea } = await preparar();
    const res = await cambiarEstado(app, token, idea.id, 'descartada');
    expect(res.status).toBe(200);
    expect(new Date(res.body.descartadaEn).toISOString()).toBe('2027-01-13T13:00:00.000Z');
    expect(new Date(res.body.reactivableHasta).toISOString()).toBe('2027-01-20T13:00:00.000Z');
  });

  it('RN-15 al terminar se guarda la fecha en que se terminó', async () => {
    let { app, token, reloj } = await preparar();
    const idea = await ideaEnDesarrollo(app, token, 'Curso de inglés');
    reloj.avanzar({ dias: 2 });
    token = await nuevoToken(app); // pasaron días: el token anterior venció
    const res = await cambiarEstado(app, token, idea.id, 'terminada');
    expect(new Date(res.body.terminadaEn).toISOString()).toBe('2027-01-15T13:00:00.000Z');
  });

  it('RN-14 una idea descartada hace 6 días se reactiva y vuelve a nueva', async () => {
    let { app, token, idea, reloj } = await preparar();
    await cambiarEstado(app, token, idea.id, 'descartada');
    reloj.avanzar({ dias: 6 });
    token = await nuevoToken(app); // pasaron días: el token anterior venció
    const res = await cambiarEstado(app, token, idea.id, 'nueva');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ estado: 'nueva', descartadaEn: null, reactivableHasta: null });
  });

  it('RN-14 a los 7 días justos todavía se puede reactivar', async () => {
    let { app, token, idea, reloj } = await preparar();
    await cambiarEstado(app, token, idea.id, 'descartada');
    reloj.avanzar({ dias: 7 });
    token = await nuevoToken(app); // pasaron días: el token anterior venció
    expect((await cambiarEstado(app, token, idea.id, 'nueva')).status).toBe(200);
  });

  it('RN-14 pasados los 7 días queda archivada y no se reactiva (422)', async () => {
    let { app, token, idea, reloj } = await preparar();
    await cambiarEstado(app, token, idea.id, 'descartada');
    reloj.avanzar({ dias: 7, minutos: 1 });
    token = await nuevoToken(app); // pasaron días: el token anterior venció
    const res = await cambiarEstado(app, token, idea.id, 'nueva');
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/archivada/i);
  });

  it('RN-14 y RN-09 no se reactiva si ya hay otra idea activa con el mismo título (409)', async () => {
    const { app, token, idea } = await preparar();
    await cambiarEstado(app, token, idea.id, 'descartada');
    await crearIdea(app, token, { titulo: 'app de gastos' });
    expect((await cambiarEstado(app, token, idea.id, 'nueva')).status).toBe(409);
  });

  it('RN-13 al descartar se borra el próximo paso, y al reactivar la idea vuelve sin él', async () => {
    const { app, token } = await preparar();
    const idea = await ideaEnDesarrollo(app, token, 'Curso de inglés');
    const descartada = await cambiarEstado(app, token, idea.id, 'descartada');
    expect(descartada.body.proximoPaso).toBeNull();
    const reactivada = await cambiarEstado(app, token, idea.id, 'nueva');
    expect(reactivada.body).toMatchObject({ estado: 'nueva', proximoPaso: null });
  });

  it('RN-13 una idea terminada conserva su próximo paso como registro', async () => {
    const { app, token } = await preparar();
    const idea = await ideaEnDesarrollo(app, token, 'Curso de inglés');
    const terminada = await cambiarEstado(app, token, idea.id, 'terminada');
    expect(terminada.body.proximoPaso).toBe('Primer paso');
  });

  it('RN-15 al descartar se cancelan los recordatorios pendientes de la idea', async () => {
    const { app, token, idea } = await preparar();
    await recordatorioDirecto(idea.id, '2027-01-14T15:00:00Z');
    await recordatorioDirecto(idea.id, '2027-01-15T15:00:00Z');
    await cambiarEstado(app, token, idea.id, 'descartada');
    const r = await pool.query('SELECT estado FROM recordatorios WHERE idea_id = $1', [idea.id]);
    expect(r.rows.map((f) => f.estado)).toEqual(['cancelado', 'cancelado']);
  });

  it('RN-15 al terminar también se cancelan, y no se tocan los de otras ideas', async () => {
    const { app, token } = await preparar();
    const idea = await ideaEnDesarrollo(app, token, 'Curso de inglés');
    const otra = (await crearIdea(app, token, { titulo: 'Otra idea' })).body;
    await recordatorioDirecto(idea.id, '2027-01-14T15:00:00Z');
    await recordatorioDirecto(otra.id, '2027-01-14T16:00:00Z');
    await cambiarEstado(app, token, idea.id, 'terminada');
    const r = await pool.query('SELECT idea_id, estado FROM recordatorios ORDER BY id');
    expect(r.rows).toEqual([
      { idea_id: idea.id, estado: 'cancelado' },
      { idea_id: otra.id, estado: 'pendiente' },
    ]);
  });
});
