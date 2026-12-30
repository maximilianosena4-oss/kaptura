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
