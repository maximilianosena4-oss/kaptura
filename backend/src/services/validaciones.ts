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

export const CATEGORIAS = ['trabajo', 'estudio', 'proyecto', 'personal', 'otra'] as const;
export const PRIORIDADES = ['alta', 'media', 'baja'] as const;
export const ESTADOS = ['nueva', 'analisis', 'desarrollo', 'terminada', 'descartada'] as const;
export type Estado = (typeof ESTADOS)[number];

// RN-05
export function validarTitulo(valor: unknown) {
  const titulo = textoObligatorio(valor, 'el título');
  largoEntre(titulo, 3, 80, 'El título');
  return titulo;
}

// RN-06
export function validarDescripcion(valor: unknown) {
  if (valor === undefined || valor === null) return '';
  if (typeof valor !== 'string') throw datosInvalidos('La descripción no es válida.');
  const descripcion = valor.trim();
  if (descripcion.length > 500) throw datosInvalidos('La descripción puede tener hasta 500 caracteres.');
  return descripcion;
}

// RN-07
export function validarOpcion<T extends string>(valor: unknown, opciones: readonly T[], campo: string): T {
  if (typeof valor !== 'string' || !opciones.includes(valor as T)) {
    throw datosInvalidos(`Valor inválido para ${campo.toLowerCase()}. Opciones: ${opciones.join(', ')}.`);
  }
  return valor as T;
}

/** RN-05 a RN-08: datos para crear una idea (el estado no se elige). */
export function validarIdeaNueva(body: any) {
  return {
    titulo: validarTitulo(body?.titulo),
    descripcion: validarDescripcion(body?.descripcion),
    categoria: body?.categoria === undefined ? 'otra' : validarOpcion(body.categoria, CATEGORIAS, 'La categoría'),
    prioridad: body?.prioridad === undefined ? 'media' : validarOpcion(body.prioridad, PRIORIDADES, 'La prioridad'),
  };
}

/** RN-05 a RN-07: datos para editar (solo los que vienen). */
export function validarEdicion(body: any) {
  const cambios: { titulo?: string; descripcion?: string; categoria?: string; prioridad?: string } = {};
  if (body?.titulo !== undefined) cambios.titulo = validarTitulo(body.titulo);
  if (body?.descripcion !== undefined) cambios.descripcion = validarDescripcion(body.descripcion);
  if (body?.categoria !== undefined) cambios.categoria = validarOpcion(body.categoria, CATEGORIAS, 'La categoría');
  if (body?.prioridad !== undefined) cambios.prioridad = validarOpcion(body.prioridad, PRIORIDADES, 'La prioridad');
  if (Object.keys(cambios).length === 0) throw datosInvalidos('No hay nada para editar.');
  return cambios;
}

// RN-13
export function validarProximoPaso(valor: unknown) {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw datosInvalidos('Para pasar a desarrollo escribí el próximo paso.');
  }
  const paso = valor.trim();
  largoEntre(paso, 3, 140, 'El próximo paso');
  return paso;
}
