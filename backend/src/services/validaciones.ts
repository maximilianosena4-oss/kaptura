import { datosInvalidos } from '../errores.js';

export function textoObligatorio(valor: unknown, campo: string): string {
  if (typeof valor !== 'string' || valor.trim() === '') throw datosInvalidos(`Falta ${campo}.`);
  return valor.trim();
}

export function largoEntre(valor: string, min: number, max: number, campo: string) {
  if (valor.length < min || valor.length > max) {
    throw datosInvalidos(`${campo} tiene que tener entre ${min} y ${max} caracteres.`);
  }
}

// RN-01 y RN-02
export function validarRegistro(body: any) {
  const nombre = textoObligatorio(body?.nombre, 'el nombre');
  largoEntre(nombre, 2, 60, 'El nombre');
  const email = textoObligatorio(body?.email, 'el email');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw datosInvalidos('El email no tiene un formato válido.');
  const password = typeof body?.password === 'string' ? body.password : '';
  if (password.length < 8) throw datosInvalidos('La contraseña tiene que tener al menos 8 caracteres.');
  return { nombre, email, password };
}
