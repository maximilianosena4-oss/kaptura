import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { pool, prepararBase, limpiarBase, appDeTest, usuarioConToken, crearIdea } from './helpers.js';

async function preparar() {
  const { app, reloj } = appDeTest();
  const token = await usuarioConToken(app);
  const idea = (await crearIdea(app, token, { titulo: 'App de gastos' })).body;
  const editar = (datos: Record<string, unknown>, id = idea.id, t = token) =>
    request(app).patch(`/api/ideas/${id}`).set('Authorization', `Bearer ${t}`).send(datos);
  return { app, reloj, token, idea, editar };
}

const ponerEstado = (id: number, estado: string) => pool.query('UPDATE ideas SET estado = $2 WHERE id = $1', [id, estado]);

describe('T-07 editar ideas (HU-05)', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('RN-10 edita título, descripción, categoría y prioridad de una idea en análisis', async () => {
    const { idea, editar, reloj } = await preparar();
    await ponerEstado(idea.id, 'analisis');
    reloj.avanzar({ horas: 1 });
    const res = await editar({ titulo: 'App de gastos compartidos', descripcion: 'Para dividir con amigos', categoria: 'proyecto', prioridad: 'alta' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ titulo: 'App de gastos compartidos', descripcion: 'Para dividir con amigos', categoria: 'proyecto', prioridad: 'alta', estado: 'analisis' });
    expect(new Date(res.body.actualizadaEn).toISOString()).toBe('2027-01-13T14:00:00.000Z');
  });

  it('RN-10 se puede editar solo un campo', async () => {
    const { editar } = await preparar();
    const res = await editar({ prioridad: 'baja' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ titulo: 'App de gastos', prioridad: 'baja' });
  });

  it('RN-10 una idea terminada no se edita (422)', async () => {
    const { idea, editar } = await preparar();
    await ponerEstado(idea.id, 'terminada');
    const res = await editar({ prioridad: 'alta' });
    expect(res.status).toBe(422);
  });

  it('RN-10 una idea descartada no se edita (422)', async () => {
    const { idea, editar } = await preparar();
    await ponerEstado(idea.id, 'descartada');
    expect((await editar({ prioridad: 'alta' })).status).toBe(422);
  });

  it('RN-09 no deja poner el título de otra idea activa (409)', async () => {
    const { app, token, editar } = await preparar();
    await crearIdea(app, token, { titulo: 'Curso de inglés' });
    const res = await editar({ titulo: 'curso de ingles' });
    expect(res.status).toBe(409);
  });

  it('RN-09 cambiar solo mayúsculas del propio título está permitido', async () => {
    const { editar } = await preparar();
    const res = await editar({ titulo: 'APP DE GASTOS' });
    expect(res.status).toBe(200);
    expect(res.body.titulo).toBe('APP DE GASTOS');
  });

  it('RN-05 y RN-07 valida los datos nuevos (400)', async () => {
    const { editar } = await preparar();
    expect((await editar({ titulo: 'ab' })).status).toBe(400);
    expect((await editar({ categoria: 'hobby' })).status).toBe(400);
  });

  it('el estado no se cambia por acá: se ignora', async () => {
    const { editar } = await preparar();
    const res = await editar({ prioridad: 'alta', estado: 'terminada' });
    expect(res.body.estado).toBe('nueva');
  });

  it('sin ningún campo para editar responde 400', async () => {
    const { editar } = await preparar();
    expect((await editar({})).status).toBe(400);
  });

  it('RN-04 no se puede editar la idea de otro usuario (404)', async () => {
    const { app, idea, editar } = await preparar();
    const otro = await usuarioConToken(app, 'otro@mail.com');
    expect((await editar({ prioridad: 'alta' }, idea.id, otro)).status).toBe(404);
  });
});
