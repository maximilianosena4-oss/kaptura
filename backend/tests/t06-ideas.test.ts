import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { pool, prepararBase, limpiarBase, appDeTest, usuarioConToken, crearIdea } from './helpers.js';

describe('T-06 crear y listar ideas (HU-03, HU-04)', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('RN-04 sin token no se pueden crear ni ver ideas (401)', async () => {
    const { app } = appDeTest();
    expect((await request(app).post('/api/ideas').send({ titulo: 'Idea' })).status).toBe(401);
    expect((await request(app).get('/api/ideas')).status).toBe(401);
  });

  it('RN-08 una idea nueva queda en estado nueva, prioridad media y categoría otra', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    const res = await crearIdea(app, token, { titulo: '  App de gastos  ' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ titulo: 'App de gastos', estado: 'nueva', prioridad: 'media', categoria: 'otra', descripcion: '' });
  });

  it('RN-08 aunque se mande un estado, la idea arranca en nueva', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    const res = await crearIdea(app, token, { titulo: 'Idea', estado: 'desarrollo' });
    expect(res.body.estado).toBe('nueva');
  });

  it('RN-07 guarda la categoría y prioridad elegidas', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    const res = await crearIdea(app, token, { titulo: 'Curso de inglés', categoria: 'estudio', prioridad: 'alta' });
    expect(res.body).toMatchObject({ categoria: 'estudio', prioridad: 'alta' });
  });

  it('RN-07 rechaza una categoría o prioridad que no existe (400)', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    expect((await crearIdea(app, token, { titulo: 'Idea', categoria: 'hobby' })).status).toBe(400);
    expect((await crearIdea(app, token, { titulo: 'Idea', prioridad: 'urgente' })).status).toBe(400);
  });

  it('RN-05 rechaza un título de menos de 3 caracteres', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    const res = await crearIdea(app, token, { titulo: ' ab ' });
    expect(res.status).toBe(400);
  });

  it('RN-05 rechaza un título de más de 80 caracteres y acepta uno de 80 justos', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    expect((await crearIdea(app, token, { titulo: 'a'.repeat(81) })).status).toBe(400);
    expect((await crearIdea(app, token, { titulo: 'a'.repeat(80) })).status).toBe(201);
  });

  it('RN-06 rechaza una descripción de más de 500 caracteres', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    const res = await crearIdea(app, token, { titulo: 'Idea', descripcion: 'x'.repeat(501) });
    expect(res.status).toBe(400);
  });

  it('RN-09 no deja repetir una idea activa aunque cambien mayúsculas, tildes o espacios (409)', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    await crearIdea(app, token, { titulo: 'App de gastos' });
    const res = await crearIdea(app, token, { titulo: 'app  de  GÁSTOS' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/ya tenés una idea/i);
  });

  it('RN-09 sí deja repetir el título de una idea descartada', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    const primera = await crearIdea(app, token, { titulo: 'App de gastos' });
    await pool.query(`UPDATE ideas SET estado = 'descartada' WHERE id = $1`, [primera.body.id]);
    expect((await crearIdea(app, token, { titulo: 'App de gastos' })).status).toBe(201);
  });

  it('RN-09 dos usuarios pueden tener ideas con el mismo título', async () => {
    const { app } = appDeTest();
    const a = await usuarioConToken(app, 'a@mail.com');
    const b = await usuarioConToken(app, 'b@mail.com');
    await crearIdea(app, a, { titulo: 'App de gastos' });
    expect((await crearIdea(app, b, { titulo: 'App de gastos' })).status).toBe(201);
  });

  it('RN-04 cada usuario ve solo sus ideas', async () => {
    const { app } = appDeTest();
    const a = await usuarioConToken(app, 'a@mail.com');
    const b = await usuarioConToken(app, 'b@mail.com');
    await crearIdea(app, a, { titulo: 'Idea de A' });
    await crearIdea(app, b, { titulo: 'Idea de B' });
    const res = await request(app).get('/api/ideas').set('Authorization', `Bearer ${a}`);
    expect(res.status).toBe(200);
    expect(res.body.map((i: any) => i.titulo)).toEqual(['Idea de A']);
  });

  it('HU-04 filtra por estado', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    const una = await crearIdea(app, token, { titulo: 'Una' });
    await crearIdea(app, token, { titulo: 'Otra' });
    await pool.query(`UPDATE ideas SET estado = 'analisis' WHERE id = $1`, [una.body.id]);
    const res = await request(app).get('/api/ideas?estado=analisis').set('Authorization', `Bearer ${token}`);
    expect(res.body.map((i: any) => i.titulo)).toEqual(['Una']);
  });

  it('HU-04 un filtro de estado que no existe da 400', async () => {
    const { app } = appDeTest();
    const token = await usuarioConToken(app);
    const res = await request(app).get('/api/ideas?estado=pausada').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('RN-04 el detalle de una idea propia responde 200 y el de una ajena 404', async () => {
    const { app } = appDeTest();
    const a = await usuarioConToken(app, 'a@mail.com');
    const b = await usuarioConToken(app, 'b@mail.com');
    const idea = await crearIdea(app, a, { titulo: 'Idea de A' });
    expect((await request(app).get(`/api/ideas/${idea.body.id}`).set('Authorization', `Bearer ${a}`)).status).toBe(200);
    expect((await request(app).get(`/api/ideas/${idea.body.id}`).set('Authorization', `Bearer ${b}`)).status).toBe(404);
    expect((await request(app).get('/api/ideas/abc').set('Authorization', `Bearer ${a}`)).status).toBe(404);
  });
});
