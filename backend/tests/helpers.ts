import dotenv from 'dotenv';
import pg from 'pg';
import { runMigrations } from '../src/db/migrate.js';

dotenv.config({ path: '.env.test', quiet: true });

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error('Falta TEST_DATABASE_URL (ver .env.example). Tiene que ser una base solo para pruebas.');
}

export const pool = new pg.Pool({ connectionString: url });

let migrado = false;
export async function prepararBase() {
  if (!migrado) {
    await runMigrations(pool);
    migrado = true;
  }
}

export async function limpiarBase() {
  await pool.query('TRUNCATE recordatorios, ideas, usuarios RESTART IDENTITY CASCADE');
}

import { createApp } from '../src/app.js';
import { RelojDeTest } from '../src/clock/reloj.js';

/** Miércoles 13/01/2027 10:00 en Argentina (13:00 UTC): la "hora cero" de los tests. */
export const INICIO = new Date('2027-01-13T13:00:00Z');

export function appDeTest() {
  const reloj = new RelojDeTest(INICIO);
  const app = createApp({ pool, reloj, jwtSecret: 'secreto-solo-para-tests', rondasHash: 4 });
  return { app, reloj };
}

import request from 'supertest';
import type { Express } from 'express';

/** Registra un usuario, inicia sesión y devuelve el token listo para usar. */
export async function usuarioConToken(app: Express, email = 'maxi@mail.com') {
  await request(app).post('/api/usuarios').send({ nombre: 'Maxi', email, password: 'clave1234' });
  const res = await request(app).post('/api/sesion').send({ email, password: 'clave1234' });
  return res.body.token as string;
}

/** Crea una idea y devuelve la respuesta. */
export function crearIdea(app: Express, token: string, datos: Record<string, unknown>) {
  return request(app).post('/api/ideas').set('Authorization', `Bearer ${token}`).send(datos);
}

/** Cambia el estado de una idea por la API. */
export function cambiarEstado(app: Express, token: string, id: number, estado: string, proximoPaso?: string) {
  return request(app).post(`/api/ideas/${id}/estado`).set('Authorization', `Bearer ${token}`).send({ estado, proximoPaso });
}

/** Crea una idea y la lleva hasta desarrollo (nueva → análisis → desarrollo). */
export async function ideaEnDesarrollo(app: Express, token: string, titulo: string) {
  const idea = (await crearIdea(app, token, { titulo })).body;
  await cambiarEstado(app, token, idea.id, 'analisis');
  const res = await cambiarEstado(app, token, idea.id, 'desarrollo', 'Primer paso');
  return res.body;
}

/** Vuelve a iniciar sesión (el token dura 24 h: después de adelantar días hace falta uno nuevo). */
export async function nuevoToken(app: Express, email = 'maxi@mail.com') {
  const res = await request(app).post('/api/sesion').send({ email, password: 'clave1234' });
  return res.body.token as string;
}

/** Agrega un recordatorio (fechaHora en hora de Argentina, "AAAA-MM-DDTHH:mm"). */
export function agregarRecordatorio(app: Express, token: string, ideaId: number, fechaHora: string) {
  return request(app).post(`/api/ideas/${ideaId}/recordatorios`).set('Authorization', `Bearer ${token}`).send({ fechaHora });
}
