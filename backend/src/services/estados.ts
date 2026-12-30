import type { Estado } from './validaciones.js';

// RN-11: los únicos cambios de estado permitidos (D-07).
export const TRANSICIONES: Record<Estado, Estado[]> = {
  nueva: ['analisis', 'descartada'],
  analisis: ['desarrollo', 'descartada'],
  desarrollo: ['terminada', 'analisis', 'descartada'],
  descartada: ['nueva'],
  terminada: [],
};

export function puedeCambiar(desde: Estado, hacia: Estado) {
  return TRANSICIONES[desde].includes(hacia);
}

export const MAXIMO_EN_DESARROLLO = 3; // RN-12
