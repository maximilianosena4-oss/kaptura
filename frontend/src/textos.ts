// Solo nombres para mostrar. Las reglas están en el backend.
export const NOMBRE_ESTADO: Record<string, string> = {
  nueva: 'Nueva',
  analisis: 'En análisis',
  desarrollo: 'En desarrollo',
  terminada: 'Terminada',
  descartada: 'Descartada',
};

export const ACCION_ESTADO: Record<string, string> = {
  analisis: 'Pasar a análisis',
  desarrollo: 'Pasar a desarrollo',
  terminada: 'Marcar como terminada',
  descartada: 'Descartar',
  nueva: 'Reactivar',
};

export const CATEGORIAS = ['trabajo', 'estudio', 'proyecto', 'personal', 'otra'];
export const PRIORIDADES = ['alta', 'media', 'baja'];
export const ESTADOS = ['nueva', 'analisis', 'desarrollo', 'terminada', 'descartada'];

export function fechaCorta(iso: string) {
  return new Date(iso).toLocaleString('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export interface Recordatorio {
  id: number;
  ideaId: number;
  fechaHora: string;
  fechaHoraArgentina: string;
  estado: 'pendiente' | 'vencido' | 'cancelado';
  ideaTitulo?: string;
}

export interface Idea {
  id: number;
  titulo: string;
  descripcion: string;
  categoria: string;
  prioridad: string;
  estado: string;
  proximoPaso: string | null;
  creadaEn: string;
  descartadaEn: string | null;
  terminadaEn: string | null;
  reactivableHasta: string | null;
  cambiosPermitidos: string[];
  recordatorios?: Recordatorio[];
}
