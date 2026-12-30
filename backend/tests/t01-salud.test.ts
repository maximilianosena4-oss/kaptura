import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('T-01 proyecto base', () => {
  it('GET /api/salud responde 200 con ok', async () => {
    const res = await request(createApp()).get('/api/salud');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('una ruta que no existe responde 404 en JSON', async () => {
    const res = await request(createApp()).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeTruthy();
  });
});

describe('T-12 CORS (lo necesita el front)', () => {
  it('acepta pedidos del origen del front', async () => {
    const res = await request(createApp({ origenesPermitidos: ['https://kaptura.netlify.app'] }))
      .get('/api/salud')
      .set('Origin', 'https://kaptura.netlify.app');
    expect(res.headers['access-control-allow-origin']).toBe('https://kaptura.netlify.app');
  });

  it('no invita a otros orígenes', async () => {
    const res = await request(createApp({ origenesPermitidos: ['https://kaptura.netlify.app'] }))
      .get('/api/salud')
      .set('Origin', 'https://otra-pagina.com');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
