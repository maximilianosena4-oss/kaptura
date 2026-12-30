import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { pool, prepararBase, limpiarBase, appDeTest, usuarioConToken, crearIdea, cambiarEstado, ideaEnDesarrollo } from './helpers.js';

async function preparar() {
  const { app, reloj } = appDeTest();
  const token = await usuarioConToken(app);
  const idea = (await crearIdea(app, token, { titulo: 'App de gastos' })).body;
  return { app, reloj, token, idea };
}

describe('T-08 cambios de estado y límite de 3 en desarrollo (HU-06)', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('RN-11 nueva → análisis está permitido', async () => {
    const { app, token, idea } = await preparar();
    const res = await cambiarEstado(app, token, idea.id, 'analisis');
    expect(res.status).toBe(200);
    expect(res.body.estado).toBe('analisis');
  });

  it('RN-11 nueva → terminada no está permitido (422)', async () => {
    const { app, token, idea } = await preparar();
    const res = await cambiarEstado(app, token, idea.id, 'terminada');
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/no se puede pasar/i);
  });

  it('RN-11 nueva → desarrollo no está permitido (hay que pasar por análisis)', async () => {
    const { app, token, idea } = await preparar();
    expect((await cambiarEstado(app, token, idea.id, 'desarrollo', 'Algo')).status).toBe(422);
  });

  it('RN-11 una idea terminada no cambia más de estado', async () => {
    const { app, token } = await preparar();
    const idea = await ideaEnDesarrollo(app, token, 'Curso de inglés');
    await cambiarEstado(app, token, idea.id, 'terminada');
    expect((await cambiarEstado(app, token, idea.id, 'analisis')).status).toBe(422);
    expect((await cambiarEstado(app, token, idea.id, 'descartada')).status).toBe(422);
  });

  it('RN-11 un estado que no existe da 400', async () => {
    const { app, token, idea } = await preparar();
    expect((await cambiarEstado(app, token, idea.id, 'pausada')).status).toBe(400);
  });

  it('RN-13 pasar a desarrollo sin próximo paso da 400', async () => {
    const { app, token, idea } = await preparar();
    await cambiarEstado(app, token, idea.id, 'analisis');
    const res = await cambiarEstado(app, token, idea.id, 'desarrollo');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/próximo paso/i);
  });

  it('RN-13 un próximo paso de menos de 3 o más de 140 caracteres da 400', async () => {
    const { app, token, idea } = await preparar();
    await cambiarEstado(app, token, idea.id, 'analisis');
    expect((await cambiarEstado(app, token, idea.id, 'desarrollo', 'ab')).status).toBe(400);
    expect((await cambiarEstado(app, token, idea.id, 'desarrollo', 'x'.repeat(141))).status).toBe(400);
  });

  it('RN-13 con próximo paso pasa a desarrollo y lo guarda', async () => {
    const { app, token, idea } = await preparar();
    await cambiarEstado(app, token, idea.id, 'analisis');
    const res = await cambiarEstado(app, token, idea.id, 'desarrollo', 'Armar el login');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ estado: 'desarrollo', proximoPaso: 'Armar el login' });
  });

  it('RN-12 con 3 ideas en desarrollo no deja pasar una cuarta (409)', async () => {
    const { app, token, idea } = await preparar();
    await ideaEnDesarrollo(app, token, 'Uno');
    await ideaEnDesarrollo(app, token, 'Dos');
    await ideaEnDesarrollo(app, token, 'Tres');
    await cambiarEstado(app, token, idea.id, 'analisis');
    const res = await cambiarEstado(app, token, idea.id, 'desarrollo', 'Cuarto paso');
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/3 ideas en desarrollo/i);
  });

  it('RN-12 el límite es por usuario: las ideas de otro no cuentan', async () => {
    const { app, token, idea } = await preparar();
    const otro = await usuarioConToken(app, 'otro@mail.com');
    await ideaEnDesarrollo(app, otro, 'Uno');
    await ideaEnDesarrollo(app, otro, 'Dos');
    await ideaEnDesarrollo(app, otro, 'Tres');
    await cambiarEstado(app, token, idea.id, 'analisis');
    expect((await cambiarEstado(app, token, idea.id, 'desarrollo', 'Paso')).status).toBe(200);
  });

  it('RN-12 y RN-13 volver de desarrollo a análisis libera el lugar y borra el próximo paso', async () => {
    const { app, token, idea } = await preparar();
    const uno = await ideaEnDesarrollo(app, token, 'Uno');
    await ideaEnDesarrollo(app, token, 'Dos');
    await ideaEnDesarrollo(app, token, 'Tres');
    const pausa = await cambiarEstado(app, token, uno.id, 'analisis');
    expect(pausa.body).toMatchObject({ estado: 'analisis', proximoPaso: null });
    await cambiarEstado(app, token, idea.id, 'analisis');
    expect((await cambiarEstado(app, token, idea.id, 'desarrollo', 'Ahora sí')).status).toBe(200);
  });

  it('RN-12 con 2 en desarrollo y dos pedidos al mismo tiempo, solo uno pasa', async () => {
    const { app, token } = await preparar();
    await ideaEnDesarrollo(app, token, 'Uno');
    await ideaEnDesarrollo(app, token, 'Dos');
    const a = (await crearIdea(app, token, { titulo: 'Candidata A' })).body;
    const b = (await crearIdea(app, token, { titulo: 'Candidata B' })).body;
    await cambiarEstado(app, token, a.id, 'analisis');
    await cambiarEstado(app, token, b.id, 'analisis');

    const respuestas = await Promise.all([
      cambiarEstado(app, token, a.id, 'desarrollo', 'Paso A'),
      cambiarEstado(app, token, b.id, 'desarrollo', 'Paso B'),
    ]);
    expect(respuestas.map((r) => r.status).sort()).toEqual([200, 409]);
    const r = await pool.query(`SELECT count(*)::int AS n FROM ideas WHERE estado = 'desarrollo'`);
    expect(r.rows[0].n).toBe(3);
  });

  it('RN-12 si otro pedido está en curso, el segundo espera y después ve el límite completo', async () => {
    const { app, token } = await preparar();
    await ideaEnDesarrollo(app, token, 'Uno');
    await ideaEnDesarrollo(app, token, 'Dos');
    const a = (await crearIdea(app, token, { titulo: 'Candidata A' })).body;
    const b = (await crearIdea(app, token, { titulo: 'Candidata B' })).body;
    await cambiarEstado(app, token, a.id, 'analisis');
    await cambiarEstado(app, token, b.id, 'analisis');
    const usuarioId = (await pool.query('SELECT id FROM usuarios')).rows[0].id;

    // Simulamos un "pedido A" a mitad de camino: tiene al usuario bloqueado.
    const pedidoA = await pool.connect();
    await pedidoA.query('BEGIN');
    await pedidoA.query('SELECT id FROM usuarios WHERE id = $1 FOR UPDATE', [usuarioId]);

    // El pedido B arranca mientras A sigue abierto.
    const pedidoB = cambiarEstado(app, token, b.id, 'desarrollo', 'Paso B').then((r) => r);
    await new Promise((listo) => setTimeout(listo, 300));

    // A termina: pasa su idea a desarrollo (ya son 3).
    await pedidoA.query(`UPDATE ideas SET estado = 'desarrollo', proximo_paso = 'Paso A' WHERE id = $1`, [a.id]);
    await pedidoA.query('COMMIT');
    pedidoA.release();

    const res = await pedidoB;
    expect(res.status).toBe(409);
    const r = await pool.query(`SELECT count(*)::int AS n FROM ideas WHERE estado = 'desarrollo'`);
    expect(r.rows[0].n).toBe(3);
  });

  it('RN-04 no se puede cambiar el estado de una idea ajena (404)', async () => {
    const { app, idea } = await preparar();
    const otro = await usuarioConToken(app, 'otro@mail.com');
    expect((await cambiarEstado(app, otro, idea.id, 'analisis')).status).toBe(404);
  });
});
