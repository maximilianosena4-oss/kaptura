import { describe, it, expect } from 'vitest';
import { RelojDeTest, relojReal } from '../src/clock/reloj.js';
import { argentinaAUtc, partesEnArgentina, utcAArgentinaTexto } from '../src/clock/zona.js';

describe('T-03 reloj', () => {
  it('el reloj real devuelve la hora actual', () => {
    const antes = Date.now();
    const ahora = relojReal.ahora().getTime();
    expect(ahora).toBeGreaterThanOrEqual(antes);
  });

  it('el reloj de test devuelve la hora que se le fija', () => {
    const reloj = new RelojDeTest(new Date('2027-01-13T13:00:00Z'));
    expect(reloj.ahora().toISOString()).toBe('2027-01-13T13:00:00.000Z');
  });

  it('el reloj de test se puede adelantar en minutos, horas y días', () => {
    const reloj = new RelojDeTest(new Date('2027-01-13T13:00:00Z'));
    reloj.avanzar({ dias: 7, horas: 2, minutos: 30 });
    expect(reloj.ahora().toISOString()).toBe('2027-01-20T15:30:00.000Z');
  });

  it('el reloj de test no se puede modificar desde afuera por la fecha que devuelve', () => {
    const reloj = new RelojDeTest(new Date('2027-01-13T13:00:00Z'));
    reloj.ahora().setUTCFullYear(2000);
    expect(reloj.ahora().getUTCFullYear()).toBe(2027);
  });
});

describe('T-03 zona horaria (RN-16)', () => {
  it('RN-16 miércoles 13/01/2027 15:00 en Argentina son las 18:00 UTC', () => {
    expect(argentinaAUtc('2027-01-13T15:00')!.toISOString()).toBe('2027-01-13T18:00:00.000Z');
  });

  it('RN-16 a las 22:30 de Argentina en UTC ya es el día siguiente', () => {
    expect(argentinaAUtc('2027-01-13T22:30')!.toISOString()).toBe('2027-01-14T01:30:00.000Z');
  });

  it('RN-16 una hora UTC de madrugada sigue siendo el día anterior en Argentina', () => {
    const p = partesEnArgentina(new Date('2027-01-14T02:30:00Z'));
    expect(p).toMatchObject({ anio: 2027, mes: 1, dia: 13, hora: 23, minuto: 30 });
  });

  it('RN-16 convierte de UTC a texto en hora de Argentina', () => {
    expect(utcAArgentinaTexto(new Date('2027-01-14T01:30:00Z'))).toBe('2027-01-13T22:30');
  });

  it('RN-16 un texto con formato inválido devuelve null', () => {
    expect(argentinaAUtc('13/01/2027 15:00')).toBeNull();
    expect(argentinaAUtc('2027-02-30T10:00')).toBeNull();
    expect(argentinaAUtc('2027-01-13T25:00')).toBeNull();
  });
});
