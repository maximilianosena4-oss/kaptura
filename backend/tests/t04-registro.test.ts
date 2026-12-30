import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { pool, prepararBase, limpiarBase, appDeTest } from './helpers.js';

const valido = { nombre: 'Maxi', email: 'maxi@mail.com', password: 'clave1234' };

describe('T-04 registro de usuario (HU-01)', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('RN-01 registra un usuario nuevo y responde 201 sin la contraseña', async () => {
    const { app } = appDeTest();
    const res = await request(app).post('/api/usuarios').send(valido);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ nombre: 'Maxi', email: 'maxi@mail.com' });
    expect(res.body.id).toBeTypeOf('number');
    expect(res.body.password).toBeUndefined();
    expect(res.body.password_hash).toBeUndefined();
  });

  it('RN-02 la contraseña se guarda hasheada, nunca en texto', async () => {
    const { app } = appDeTest();
    await request(app).post('/api/usuarios').send(valido);
    const r = await pool.query('SELECT password_hash FROM usuarios');
    expect(r.rows[0].password_hash).not.toBe('clave1234');
    expect(r.rows[0].password_hash).toMatch(/^\$2[aby]\$/);
  });

  it('RN-01 rechaza un email ya registrado aunque cambien las mayúsculas (409)', async () => {
    const { app } = appDeTest();
    await request(app).post('/api/usuarios').send(valido);
    const res = await request(app).post('/api/usuarios').send({ ...valido, email: 'MAXI@Mail.com' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/ya está registrado/i);
  });

  it('RN-02 rechaza una contraseña de 7 caracteres (400)', async () => {
    const { app } = appDeTest();
    const res = await request(app).post('/api/usuarios').send({ ...valido, password: '1234567' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/8/);
  });

  it('RN-01 rechaza un email con formato inválido (400)', async () => {
    const { app } = appDeTest();
    const res = await request(app).post('/api/usuarios').send({ ...valido, email: 'maxi-mail.com' });
    expect(res.status).toBe(400);
  });

  it('RN-01 rechaza un nombre de menos de 2 caracteres (400)', async () => {
    const { app } = appDeTest();
    const res = await request(app).post('/api/usuarios').send({ ...valido, nombre: ' M ' });
    expect(res.status).toBe(400);
  });

  it('RN-01 rechaza un pedido sin datos (400)', async () => {
    const { app } = appDeTest();
    const res = await request(app).post('/api/usuarios').send({});
    expect(res.status).toBe(400);
  });
});
