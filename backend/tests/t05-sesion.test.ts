import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import express from 'express';
import request from 'supertest';
import { pool, prepararBase, limpiarBase, appDeTest } from './helpers.js';
import { crearAuth } from '../src/middleware/auth.js';

const usuario = { nombre: 'Maxi', email: 'maxi@mail.com', password: 'clave1234' };

async function registrarYEntrar() {
  const { app, reloj } = appDeTest();
  await request(app).post('/api/usuarios').send(usuario);
  const res = await request(app).post('/api/sesion').send({ email: usuario.email, password: usuario.password });
  return { app, reloj, res };
}

/** App mínima con una ruta protegida, para probar solo el middleware. */
function appProtegida(reloj: any) {
  const app = express();
  app.get('/protegida', crearAuth({ jwtSecret: 'secreto-solo-para-tests', reloj }), (req, res) => {
    res.json({ usuarioId: (req as any).usuarioId });
  });
  app.use((err: any, _req: any, res: any, _next: any) => res.status(err.status ?? 500).json({ error: err.message }));
  return app;
}

describe('T-05 login, token y middleware (HU-02)', () => {
  beforeAll(prepararBase);
  beforeEach(limpiarBase);
  afterAll(() => pool.end());

  it('RN-03 con email y contraseña correctos devuelve un token y los datos del usuario', async () => {
    const { res } = await registrarYEntrar();
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.usuario).toMatchObject({ nombre: 'Maxi', email: 'maxi@mail.com' });
  });

  it('RN-03 el token vence 24 horas después del login (según el reloj)', async () => {
    const { res } = await registrarYEntrar();
    expect(res.body.venceEn).toBe('2027-01-14T13:00:00.000Z');
  });

  it('RN-03 el login no distingue mayúsculas en el email', async () => {
    const { app } = await registrarYEntrar();
    const res = await request(app).post('/api/sesion').send({ email: 'MAXI@mail.COM', password: 'clave1234' });
    expect(res.status).toBe(200);
  });

  it('RN-03 contraseña incorrecta → 401 con mensaje genérico', async () => {
    const { app } = await registrarYEntrar();
    const res = await request(app).post('/api/sesion').send({ email: usuario.email, password: 'otraclave' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Email o contraseña incorrectos');
  });

  it('RN-03 email inexistente → el mismo mensaje genérico', async () => {
    const { app } = await registrarYEntrar();
    const res = await request(app).post('/api/sesion').send({ email: 'nadie@mail.com', password: 'clave1234' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Email o contraseña incorrectos');
  });

  it('RN-04 sin token el middleware responde 401', async () => {
    const { reloj } = await registrarYEntrar();
    const res = await request(appProtegida(reloj)).get('/protegida');
    expect(res.status).toBe(401);
  });

  it('RN-04 con un token inventado responde 401', async () => {
    const { reloj } = await registrarYEntrar();
    const res = await request(appProtegida(reloj)).get('/protegida').set('Authorization', 'Bearer cualquiercosa');
    expect(res.status).toBe(401);
  });

  it('RN-04 con token válido deja pasar y sabe quién es el usuario', async () => {
    const { reloj, res: login } = await registrarYEntrar();
    const res = await request(appProtegida(reloj)).get('/protegida').set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.usuarioId).toBe(login.body.usuario.id);
  });

  it('RN-03 a las 23 h 59 min del login el token todavía sirve', async () => {
    const { reloj, res: login } = await registrarYEntrar();
    reloj.avanzar({ horas: 23, minutos: 59 });
    const res = await request(appProtegida(reloj)).get('/protegida').set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
  });

  it('RN-03 pasadas las 24 horas el token venció → 401', async () => {
    const { reloj, res: login } = await registrarYEntrar();
    reloj.avanzar({ horas: 24, minutos: 1 });
    const res = await request(appProtegida(reloj)).get('/protegida').set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(401);
  });
});
